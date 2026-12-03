from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import Assignment, Course, Startup, StartupStage, StartupStatus


@dataclass
class StartupFilters:
    q: str | None = None
    status: StartupStatus | None = None
    stage: StartupStage | None = None
    assignment_id: int | None = None
    course_id: int | None = None
    owner_id: int | None = None
    mentor_id: int | None = None
    sort: str = "created_at"
    order: str = "desc"


SORT_FIELDS = {
    "created_at": Startup.created_at,
    "updated_at": Startup.updated_at,
    "title": Startup.title,
    "status": Startup.status,
}


class StartupRepository:
    def __init__(self, db: Session):
        self.db = db

    def _base(self):
        return select(Startup).options(
            selectinload(Startup.owner),
            selectinload(Startup.assignment).selectinload(Assignment.course),
            selectinload(Startup.evaluations),
            selectinload(Startup.review),
        )

    def get(self, startup_id: int) -> Startup | None:
        return self.db.scalar(self._base().where(Startup.id == startup_id))

    def list(self, f: StartupFilters, page: int, size: int) -> tuple[list[Startup], int]:
        stmt = self._base().join(Startup.assignment).join(Assignment.course)
        if f.q:
            like = f"%{f.q.lower()}%"
            stmt = stmt.where(
                or_(func.lower(Startup.title).like(like), func.lower(Startup.problem).like(like))
            )
        if f.status:
            stmt = stmt.where(Startup.status == f.status)
        if f.stage:
            stmt = stmt.where(Startup.stage == f.stage)
        if f.assignment_id:
            stmt = stmt.where(Startup.assignment_id == f.assignment_id)
        if f.course_id:
            stmt = stmt.where(Assignment.course_id == f.course_id)
        if f.owner_id:
            stmt = stmt.where(Startup.owner_id == f.owner_id)
        if f.mentor_id:
            stmt = stmt.where(Course.mentor_id == f.mentor_id)
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        column = SORT_FIELDS.get(f.sort, Startup.created_at)
        direction = asc if f.order == "asc" else desc
        items = self.db.scalars(
            stmt.order_by(direction(column), desc(Startup.id)).offset((page - 1) * size).limit(size)
        ).all()
        return list(items), total

    def add(self, startup: Startup) -> Startup:
        self.db.add(startup)
        self.db.commit()
        return self.get(startup.id)

    def save(self, startup: Startup) -> Startup:
        self.db.commit()
        return self.get(startup.id)

    def delete(self, startup: Startup) -> None:
        self.db.delete(startup)
        self.db.commit()

    def count_by_status(self) -> dict[str, int]:
        rows = self.db.execute(select(Startup.status, func.count()).group_by(Startup.status)).all()
        return {status.value: count for status, count in rows}
