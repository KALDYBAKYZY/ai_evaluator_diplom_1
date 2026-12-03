from fastapi import APIRouter, BackgroundTasks, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import User
from app.repositories.evaluation_repository import EvaluationRepository
from app.schemas.evaluation import (
    CriterionOut,
    EvaluateRequest,
    EvaluationOut,
    ReviewOut,
    ReviewRequest,
)
from app.services.evaluation_service import EvaluationService, process_evaluation

router = APIRouter(tags=["Evaluations"])


@router.get("/criteria", response_model=list[CriterionOut])
def list_criteria(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return EvaluationRepository(db).list_criteria()


@router.post(
    "/startups/{startup_id}/evaluations",
    response_model=EvaluationOut,
    status_code=status.HTTP_202_ACCEPTED,
)
def start_evaluation(
    startup_id: int,
    background: BackgroundTasks,
    data: EvaluateRequest | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    mode = (data or EvaluateRequest()).mode
    evaluation = EvaluationService(db).start(startup_id, user, mode)
    background.add_task(process_evaluation, evaluation.id)
    return EvaluationRepository(db).get(evaluation.id)


@router.get("/startups/{startup_id}/evaluations/latest", response_model=EvaluationOut)
def latest_evaluation(startup_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return EvaluationService(db).latest(startup_id, user)


@router.get("/startups/{startup_id}/evaluations", response_model=list[EvaluationOut])
def evaluation_history(startup_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return EvaluationService(db).history(startup_id, user)


@router.get("/startups/{startup_id}/review", response_model=ReviewOut)
def get_review(startup_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return EvaluationService(db).get_review(startup_id, user)


@router.put("/startups/{startup_id}/review", response_model=ReviewOut)
def put_review(
    startup_id: int, data: ReviewRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    return EvaluationService(db).review(startup_id, data, user)
