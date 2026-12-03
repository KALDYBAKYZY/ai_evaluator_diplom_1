from __future__ import annotations

import logging
import time

from sqlalchemy.orm import Session

from app.ai.agents import run_evaluation
from app.ai.document import build_document
from app.ai.providers import LLMProvider, ProviderError, get_provider
from app.core.database import SessionLocal
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationAppError
from app.models import (
    CriterionScore,
    Evaluation,
    EvaluationMode,
    EvaluationStatus,
    MentorReview,
    Startup,
    StartupStatus,
    User,
    UserRole,
)
from app.repositories.evaluation_repository import EvaluationRepository
from app.repositories.startup_repository import StartupRepository
from app.schemas.evaluation import ReviewRequest
from app.services.startup_service import StartupService

logger = logging.getLogger(__name__)


def startup_fields(startup: Startup) -> dict:
    return {
        "title": startup.title,
        "problem": startup.problem,
        "solution": startup.solution,
        "market": startup.market,
        "business_model": startup.business_model,
        "team": startup.team,
        "stage": startup.stage.value,
    }


class EvaluationService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = EvaluationRepository(db)
        self.startups = StartupService(db)

    def start(self, startup_id: int, user: User, mode: EvaluationMode) -> Evaluation:
        startup = self.startups.get_for_user(startup_id, user)
        if startup.status == StartupStatus.evaluating:
            raise ConflictError("Оценка уже выполняется")
        if user.role == UserRole.student and startup.status == StartupStatus.reviewed:
            raise ConflictError("Стартап уже проверен преподавателем")
        if mode != EvaluationMode.multi_agent:
            raise ValidationAppError("Сейчас доступен только режим multi_agent")
        try:
            provider = get_provider()
        except ProviderError as exc:
            raise ValidationAppError(str(exc)) from exc
        evaluation = Evaluation(
            startup_id=startup.id,
            mode=mode,
            status=EvaluationStatus.pending,
            provider=provider.name,
            model=provider.model,
        )
        startup.status = StartupStatus.evaluating
        return self.repo.add(evaluation)

    def latest(self, startup_id: int, user: User) -> Evaluation:
        self.startups.get_for_user(startup_id, user)
        evaluation = self.repo.latest_for_startup(startup_id)
        if evaluation is None:
            raise NotFoundError("Оценки ещё нет")
        return evaluation

    def history(self, startup_id: int, user: User) -> list[Evaluation]:
        self.startups.get_for_user(startup_id, user)
        return self.repo.list_for_startup(startup_id)

    def get_review(self, startup_id: int, user: User) -> MentorReview:
        self.startups.get_for_user(startup_id, user)
        review = self.repo.get_review(startup_id)
        if review is None:
            raise NotFoundError("Преподаватель ещё не проверил стартап")
        return review

    def review(self, startup_id: int, data: ReviewRequest, user: User) -> MentorReview:
        startup = self.startups.get_for_user(startup_id, user)
        if not self.startups.can_review(startup, user):
            if user.role not in (UserRole.mentor, UserRole.admin):
                raise ForbiddenError("Проверять стартапы может только преподаватель")
            raise ConflictError("Сначала нужна завершённая оценка ИИ")
        evaluation = self.repo.latest_for_startup(startup_id)
        if evaluation is None or evaluation.status != EvaluationStatus.done:
            raise ConflictError("Сначала нужна завершённая оценка ИИ")
        scores = {s.criterion_id: s for s in evaluation.scores}
        for override in data.overrides:
            if override.criterion_id not in scores:
                raise ValidationAppError("Критерий не найден в оценке")
            scores[override.criterion_id].mentor_score = override.mentor_score
        review = self.repo.get_review(startup_id)
        if review is None:
            review = MentorReview(startup_id=startup_id, mentor_id=user.id)
            self.db.add(review)
        review.mentor_id = user.id
        review.final_score = round(data.final_score, 2)
        review.comment = data.comment.strip()
        startup.status = StartupStatus.reviewed
        self.repo.commit()
        return self.repo.get_review(startup_id)


def process_evaluation(evaluation_id: int, provider: LLMProvider | None = None) -> None:
    db = SessionLocal()
    started = time.perf_counter()
    try:
        repo = EvaluationRepository(db)
        evaluation = repo.get(evaluation_id)
        if evaluation is None:
            return
        startup = StartupRepository(db).get(evaluation.startup_id)
        criteria = repo.list_criteria()
        try:
            provider = provider or get_provider()
            document = build_document(startup_fields(startup), startup.slides)
            result = run_evaluation(
                document,
                [
                    {
                        "key": c.key,
                        "name": c.name,
                        "description": c.description,
                        "weight": c.weight,
                        "agent_name": c.agent_name,
                    }
                    for c in criteria
                ],
                provider,
            )
            by_key = {c.key: c for c in criteria}
            for item in result["results"]:
                evaluation.scores.append(
                    CriterionScore(
                        criterion_id=by_key[item["key"]].id,
                        score=item["score"],
                        justification=item["justification"],
                        quote=item["quote"],
                        slide=item["slide"],
                        quote_verified=item.get("quote_verified", False),
                    )
                )
            summary = result["summary"]
            evaluation.total_score = result["total_score"]
            evaluation.percent = result["percent"]
            evaluation.summary = summary["summary"]
            evaluation.strengths = summary["strengths"]
            evaluation.weaknesses = summary["weaknesses"]
            evaluation.recommendations = summary["recommendations"]
            evaluation.status = EvaluationStatus.done
            startup.status = StartupStatus.evaluated
        except Exception as exc:
            logger.exception("Evaluation %s failed", evaluation_id)
            db.rollback()
            evaluation = repo.get(evaluation_id)
            startup = StartupRepository(db).get(evaluation.startup_id)
            evaluation.status = EvaluationStatus.failed
            evaluation.error = (
                str(exc) if isinstance(exc, ProviderError) else "Не удалось выполнить оценку. Попробуйте ещё раз"
            )
            startup.status = StartupStatus.error
        evaluation.duration_ms = int((time.perf_counter() - started) * 1000)
        db.commit()
    finally:
        db.close()
