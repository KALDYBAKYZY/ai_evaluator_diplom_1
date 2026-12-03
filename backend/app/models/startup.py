from sqlalchemy import JSON, ForeignKey, Index, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, enum_column
from app.models.enums import StartupStage, StartupStatus


class Startup(TimestampMixin, Base):
    __tablename__ = "startups"
    __table_args__ = (Index("ix_startups_assignment_status", "assignment_id", "status"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    assignment_id: Mapped[int] = mapped_column(
        ForeignKey("assignments.id", ondelete="CASCADE"), nullable=False, index=True
    )
    owner_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    problem: Mapped[str] = mapped_column(Text, nullable=False)
    solution: Mapped[str] = mapped_column(Text, nullable=False)
    market: Mapped[str] = mapped_column(Text, default="", nullable=False)
    business_model: Mapped[str] = mapped_column(Text, default="", nullable=False)
    team: Mapped[str] = mapped_column(Text, default="", nullable=False)
    stage: Mapped[StartupStage] = mapped_column(
        enum_column(StartupStage), default=StartupStage.idea, nullable=False
    )
    status: Mapped[StartupStatus] = mapped_column(
        enum_column(StartupStatus), default=StartupStatus.submitted, nullable=False, index=True
    )
    file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    file_path: Mapped[str | None] = mapped_column(String(500), nullable=True)
    slides: Mapped[list | None] = mapped_column(JSON, nullable=True)

    owner = relationship("User", back_populates="startups")
    assignment = relationship("Assignment", back_populates="startups")
    evaluations = relationship(
        "Evaluation",
        back_populates="startup",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Evaluation.id.desc()",
    )
    review = relationship(
        "MentorReview",
        back_populates="startup",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
