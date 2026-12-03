from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.models.enums import StartupStage, StartupStatus
from app.schemas.common import ORMModel
from app.schemas.user import UserShort


class StartupBase(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    problem: str = Field(min_length=10, max_length=5000)
    solution: str = Field(min_length=10, max_length=5000)
    market: str = Field(default="", max_length=5000)
    business_model: str = Field(default="", max_length=5000)
    team: str = Field(default="", max_length=5000)
    stage: StartupStage = StartupStage.idea

    @field_validator("title", "problem", "solution")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return v.strip()


class StartupCreate(StartupBase):
    assignment_id: int = Field(gt=0)


class StartupUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    problem: str | None = Field(default=None, min_length=10, max_length=5000)
    solution: str | None = Field(default=None, min_length=10, max_length=5000)
    market: str | None = Field(default=None, max_length=5000)
    business_model: str | None = Field(default=None, max_length=5000)
    team: str | None = Field(default=None, max_length=5000)
    stage: StartupStage | None = None


class StartupListItem(ORMModel):
    id: int
    title: str
    stage: StartupStage
    status: StartupStatus
    assignment_id: int
    assignment_title: str = ""
    course_title: str = ""
    owner: UserShort
    last_score: float | None = None
    final_score: float | None = None
    created_at: datetime
    updated_at: datetime


class StartupOut(StartupListItem):
    problem: str
    solution: str
    market: str
    business_model: str
    team: str
    file_name: str | None
    slides_count: int = 0
    course_id: int = 0
    can_edit: bool = False
    can_review: bool = False
