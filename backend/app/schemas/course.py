from datetime import datetime

from pydantic import BaseModel, Field, field_validator

from app.schemas.common import ORMModel
from app.schemas.user import UserShort


def strip_required(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("Поле не может быть пустым")
    return value


class CourseCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=5000)

    @field_validator("title")
    @classmethod
    def clean_title(cls, v: str) -> str:
        return strip_required(v)


class CourseUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=5000)


class CourseOut(ORMModel):
    id: int
    title: str
    description: str
    mentor: UserShort
    assignments_count: int = 0
    created_at: datetime


class AssignmentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=5000)
    deadline: datetime | None = None

    @field_validator("title")
    @classmethod
    def clean_title(cls, v: str) -> str:
        return strip_required(v)


class AssignmentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    deadline: datetime | None = None


class AssignmentOut(ORMModel):
    id: int
    course_id: int
    course_title: str = ""
    title: str
    description: str
    deadline: datetime | None
    startups_count: int = 0
    created_at: datetime
