from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, enum_column
from app.models.enums import EvaluationMode, EvaluationStatus


class Criterion(Base):
    __tablename__ = "criteria"
    __table_args__ = (CheckConstraint("weight > 0 AND weight <= 100", name="ck_criteria_weight"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    weight: Mapped[int] = mapped_column(Integer, nullable=False)
    agent_name: Mapped[str] = mapped_column(String(120), nullable=False)


class Evaluation(TimestampMixin, Base):
    __tablename__ = "evaluations"

    id: Mapped[int] = mapped_column(primary_key=True)
    startup_id: Mapped[int] = mapped_column(
        ForeignKey("startups.id", ondelete="CASCADE"), nullable=False, index=True
    )
    mode: Mapped[EvaluationMode] = mapped_column(
        enum_column(EvaluationMode), default=EvaluationMode.multi_agent, nullable=False
    )
    status: Mapped[EvaluationStatus] = mapped_column(
        enum_column(EvaluationStatus), default=EvaluationStatus.pending, nullable=False
    )
    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    total_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    percent: Mapped[int | None] = mapped_column(Integer, nullable=True)
    summary: Mapped[str] = mapped_column(Text, default="", nullable=False)
    strengths: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    weaknesses: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    recommendations: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    duration_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    startup = relationship("Startup", back_populates="evaluations")
    scores = relationship(
        "CriterionScore",
        back_populates="evaluation",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="CriterionScore.criterion_id",
    )


class CriterionScore(Base):
    __tablename__ = "criterion_scores"
    __table_args__ = (
        UniqueConstraint("evaluation_id", "criterion_id", name="uq_score_eval_criterion"),
        CheckConstraint("score BETWEEN 1 AND 5", name="ck_score_range"),
        CheckConstraint(
            "mentor_score IS NULL OR mentor_score BETWEEN 1 AND 5", name="ck_mentor_score_range"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    evaluation_id: Mapped[int] = mapped_column(
        ForeignKey("evaluations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    criterion_id: Mapped[int] = mapped_column(
        ForeignKey("criteria.id", ondelete="RESTRICT"), nullable=False
    )
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    mentor_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    justification: Mapped[str] = mapped_column(Text, nullable=False)
    quote: Mapped[str] = mapped_column(Text, default="", nullable=False)
    slide: Mapped[int | None] = mapped_column(Integer, nullable=True)
    quote_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    evaluation = relationship("Evaluation", back_populates="scores")
    criterion = relationship("Criterion")


class MentorReview(TimestampMixin, Base):
    __tablename__ = "mentor_reviews"
    __table_args__ = (
        CheckConstraint("final_score BETWEEN 1 AND 5", name="ck_review_final_score"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    startup_id: Mapped[int] = mapped_column(
        ForeignKey("startups.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    mentor_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    final_score: Mapped[float] = mapped_column(Float, nullable=False)
    comment: Mapped[str] = mapped_column(Text, default="", nullable=False)

    startup = relationship("Startup", back_populates="review")
    mentor = relationship("User")
