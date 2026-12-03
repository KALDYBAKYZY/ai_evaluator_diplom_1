from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import Assignment, Course, Startup


class CourseRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, course_id: int) -> Course | None:
        return self.db.scalar(
            select(Course).options(selectinload(Course.mentor)).where(Course.id == course_id)
        )

    def list(self, q: str | None, mentor_id: int | None, page: int, size: int) -> tuple[list, int]:
        count_sub = (
            select(Assignment.course_id, func.count(Assignment.id).label("cnt"))
            .group_by(Assignment.course_id)
            .subquery()
        )
        stmt = (
            select(Course, func.coalesce(count_sub.c.cnt, 0))
            .outerjoin(count_sub, count_sub.c.course_id == Course.id)
            .options(selectinload(Course.mentor))
        )
        if q:
            stmt = stmt.where(func.lower(Course.title).like(f"%{q.lower()}%"))
        if mentor_id:
            stmt = stmt.where(Course.mentor_id == mentor_id)
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        rows = self.db.execute(
            stmt.order_by(Course.created_at.desc(), Course.id.desc())
            .offset((page - 1) * size)
            .limit(size)
        ).all()
        return [(course, count) for course, count in rows], total

    def count_assignments(self, course_id: int) -> int:
        return self.db.scalar(
            select(func.count(Assignment.id)).where(Assignment.course_id == course_id)
        ) or 0

    def add(self, obj):
        self.db.add(obj)
        self.db.commit()
        self.db.refresh(obj)
        return obj

    def save(self, obj):
        self.db.commit()
        self.db.refresh(obj)
        return obj

    def delete(self, obj) -> None:
        self.db.delete(obj)
        self.db.commit()

    def get_assignment(self, assignment_id: int) -> Assignment | None:
        return self.db.scalar(
            select(Assignment)
            .options(selectinload(Assignment.course))
            .where(Assignment.id == assignment_id)
        )

    def list_assignments(self, course_id: int) -> list[tuple[Assignment, int]]:
        count_sub = (
            select(Startup.assignment_id, func.count(Startup.id).label("cnt"))
            .group_by(Startup.assignment_id)
            .subquery()
        )
        rows = self.db.execute(
            select(Assignment, func.coalesce(count_sub.c.cnt, 0))
            .outerjoin(count_sub, count_sub.c.assignment_id == Assignment.id)
            .options(selectinload(Assignment.course))
            .where(Assignment.course_id == course_id)
            .order_by(Assignment.id)
        ).all()
        return [(a, c) for a, c in rows]

    def count_startups(self, assignment_id: int) -> int:
        return self.db.scalar(
            select(func.count(Startup.id)).where(Startup.assignment_id == assignment_id)
        ) or 0
