from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Criterion, CriterionScore, Evaluation, MentorReview


class EvaluationRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_criteria(self) -> list[Criterion]:
        return list(self.db.scalars(select(Criterion).order_by(Criterion.id)).all())

    def get(self, evaluation_id: int) -> Evaluation | None:
        return self.db.scalar(
            select(Evaluation)
            .options(selectinload(Evaluation.scores).selectinload(CriterionScore.criterion))
            .where(Evaluation.id == evaluation_id)
        )

    def latest_for_startup(self, startup_id: int) -> Evaluation | None:
        return self.db.scalar(
            select(Evaluation)
            .options(selectinload(Evaluation.scores).selectinload(CriterionScore.criterion))
            .where(Evaluation.startup_id == startup_id)
            .order_by(Evaluation.id.desc())
            .limit(1)
        )

    def list_for_startup(self, startup_id: int) -> list[Evaluation]:
        return list(
            self.db.scalars(
                select(Evaluation)
                .options(selectinload(Evaluation.scores).selectinload(CriterionScore.criterion))
                .where(Evaluation.startup_id == startup_id)
                .order_by(Evaluation.id.desc())
            ).all()
        )

    def add(self, obj):
        self.db.add(obj)
        self.db.commit()
        self.db.refresh(obj)
        return obj

    def commit(self) -> None:
        self.db.commit()

    def get_review(self, startup_id: int) -> MentorReview | None:
        return self.db.scalar(
            select(MentorReview)
            .options(selectinload(MentorReview.mentor))
            .where(MentorReview.startup_id == startup_id)
        )
