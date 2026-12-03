from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import EvaluationMode, EvaluationStatus
from app.schemas.common import ORMModel
from app.schemas.user import UserShort


class CriterionOut(ORMModel):
    id: int
    key: str
    name: str
    description: str
    weight: int
    agent_name: str


class CriterionScoreOut(ORMModel):
    id: int
    criterion: CriterionOut
    score: int
    mentor_score: int | None
    justification: str
    quote: str
    slide: int | None
    quote_verified: bool


class EvaluationOut(ORMModel):
    id: int
    startup_id: int
    mode: EvaluationMode
    status: EvaluationStatus
    provider: str
    model: str
    total_score: float | None
    percent: int | None
    summary: str
    strengths: list[str]
    weaknesses: list[str]
    recommendations: list[str]
    error: str | None
    duration_ms: int | None
    scores: list[CriterionScoreOut]
    created_at: datetime


class EvaluateRequest(BaseModel):
    mode: EvaluationMode = EvaluationMode.multi_agent


class CriterionOverride(BaseModel):
    criterion_id: int = Field(gt=0)
    mentor_score: int = Field(ge=1, le=5)


class ReviewRequest(BaseModel):
    final_score: float = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=5000)
    overrides: list[CriterionOverride] = Field(default_factory=list, max_length=20)


class ReviewOut(ORMModel):
    id: int
    startup_id: int
    final_score: float
    comment: str
    mentor: UserShort
    created_at: datetime
    updated_at: datetime
