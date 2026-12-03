from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.exceptions import ForbiddenError, NotFoundError
from app.models import Assignment, Course, User, UserRole
from app.repositories.course_repository import CourseRepository
from app.schemas.course import AssignmentCreate, AssignmentUpdate, CourseCreate, CourseUpdate


def course_to_dict(course: Course, assignments_count: int) -> dict:
    return {
        "id": course.id,
        "title": course.title,
        "description": course.description,
        "mentor": course.mentor,
        "assignments_count": assignments_count,
        "created_at": course.created_at,
    }


def assignment_to_dict(assignment: Assignment, startups_count: int) -> dict:
    return {
        "id": assignment.id,
        "course_id": assignment.course_id,
        "course_title": assignment.course.title if assignment.course else "",
        "title": assignment.title,
        "description": assignment.description,
        "deadline": assignment.deadline,
        "startups_count": startups_count,
        "created_at": assignment.created_at,
    }


class CourseService:
    def __init__(self, db: Session):
        self.repo = CourseRepository(db)

    def _check_owner(self, course: Course, user: User) -> None:
        if user.role != UserRole.admin and course.mentor_id != user.id:
            raise ForbiddenError("Изменять курс может только его преподаватель или администратор")

    def get(self, course_id: int) -> Course:
        course = self.repo.get(course_id)
        if course is None:
            raise NotFoundError("Курс не найден")
        return course

    def list(self, q: str | None, mine: bool, user: User, page: int, size: int):
        mentor_id = user.id if mine and user.role == UserRole.mentor else None
        rows, total = self.repo.list(q, mentor_id, page, size)
        return [course_to_dict(c, n) for c, n in rows], total

    def get_out(self, course_id: int) -> dict:
        course = self.get(course_id)
        return course_to_dict(course, self.repo.count_assignments(course_id))

    def create(self, data: CourseCreate, user: User) -> dict:
        course = self.repo.add(Course(**data.model_dump(), mentor_id=user.id))
        return self.get_out(course.id)

    def update(self, course_id: int, data: CourseUpdate, user: User) -> dict:
        course = self.get(course_id)
        self._check_owner(course, user)
        for field, value in data.model_dump(exclude_unset=True).items():
            if value is not None:
                setattr(course, field, value.strip() if isinstance(value, str) else value)
        self.repo.save(course)
        return self.get_out(course_id)

    def delete(self, course_id: int, user: User) -> None:
        course = self.get(course_id)
        self._check_owner(course, user)
        self.repo.delete(course)

    def get_assignment(self, assignment_id: int) -> Assignment:
        assignment = self.repo.get_assignment(assignment_id)
        if assignment is None:
            raise NotFoundError("Задание не найдено")
        return assignment

    def list_assignments(self, course_id: int) -> list[dict]:
        self.get(course_id)
        return [assignment_to_dict(a, n) for a, n in self.repo.list_assignments(course_id)]

    def get_assignment_out(self, assignment_id: int) -> dict:
        assignment = self.get_assignment(assignment_id)
        return assignment_to_dict(assignment, self.repo.count_startups(assignment_id))

    def create_assignment(self, course_id: int, data: AssignmentCreate, user: User) -> dict:
        course = self.get(course_id)
        self._check_owner(course, user)
        assignment = self.repo.add(Assignment(**data.model_dump(), course_id=course_id))
        return self.get_assignment_out(assignment.id)

    def update_assignment(self, assignment_id: int, data: AssignmentUpdate, user: User) -> dict:
        assignment = self.get_assignment(assignment_id)
        self._check_owner(assignment.course, user)
        for field, value in data.model_dump(exclude_unset=True).items():
            if field == "deadline" or value is not None:
                setattr(assignment, field, value.strip() if isinstance(value, str) else value)
        self.repo.save(assignment)
        return self.get_assignment_out(assignment_id)

    def delete_assignment(self, assignment_id: int, user: User) -> None:
        assignment = self.get_assignment(assignment_id)
        self._check_owner(assignment.course, user)
        self.repo.delete(assignment)
