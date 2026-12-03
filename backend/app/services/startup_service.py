from __future__ import annotations

from pathlib import Path

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.ai.extractor import ExtractionError, extract_slides
from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationAppError
from app.models import EvaluationStatus, Startup, StartupStatus, User, UserRole
from app.repositories.course_repository import CourseRepository
from app.repositories.startup_repository import StartupFilters, StartupRepository
from app.schemas.startup import StartupCreate, StartupUpdate
from app.services import file_service

LOCKED_FOR_OWNER = {StartupStatus.evaluating, StartupStatus.reviewed}


def last_score(startup: Startup) -> float | None:
    for evaluation in startup.evaluations:
        if evaluation.status == EvaluationStatus.done:
            return evaluation.total_score
    return None


class StartupService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = StartupRepository(db)
        self.courses = CourseRepository(db)

    def is_course_mentor(self, startup: Startup, user: User) -> bool:
        return user.role == UserRole.mentor and startup.assignment.course.mentor_id == user.id

    def can_view(self, startup: Startup, user: User) -> bool:
        return (
            user.role == UserRole.admin
            or startup.owner_id == user.id
            or self.is_course_mentor(startup, user)
        )

    def can_edit(self, startup: Startup, user: User) -> bool:
        if startup.status == StartupStatus.evaluating:
            return False
        if user.role == UserRole.admin:
            return True
        return startup.owner_id == user.id and startup.status not in LOCKED_FOR_OWNER

    def can_review(self, startup: Startup, user: User) -> bool:
        if startup.status == StartupStatus.evaluating:
            return False
        has_result = last_score(startup) is not None
        return has_result and (user.role == UserRole.admin or self.is_course_mentor(startup, user))

    def to_list_item(self, startup: Startup) -> dict:
        return {
            "id": startup.id,
            "title": startup.title,
            "stage": startup.stage,
            "status": startup.status,
            "assignment_id": startup.assignment_id,
            "assignment_title": startup.assignment.title,
            "course_title": startup.assignment.course.title,
            "owner": startup.owner,
            "last_score": last_score(startup),
            "final_score": startup.review.final_score if startup.review else None,
            "created_at": startup.created_at,
            "updated_at": startup.updated_at,
        }

    def to_out(self, startup: Startup, user: User) -> dict:
        return {
            **self.to_list_item(startup),
            "problem": startup.problem,
            "solution": startup.solution,
            "market": startup.market,
            "business_model": startup.business_model,
            "team": startup.team,
            "file_name": startup.file_name,
            "slides_count": len(startup.slides or []),
            "course_id": startup.assignment.course_id,
            "can_edit": self.can_edit(startup, user),
            "can_review": self.can_review(startup, user),
        }

    def get_for_user(self, startup_id: int, user: User) -> Startup:
        startup = self.repo.get(startup_id)
        if startup is None:
            raise NotFoundError("Стартап не найден")
        if not self.can_view(startup, user):
            raise ForbiddenError("У вас нет доступа к этому стартапу")
        return startup

    def list(self, filters: StartupFilters, user: User, page: int, size: int):
        if user.role == UserRole.student:
            filters.owner_id = user.id
        elif user.role == UserRole.mentor:
            filters.mentor_id = user.id
        items, total = self.repo.list(filters, page, size)
        return [self.to_list_item(s) for s in items], total

    async def _attach_file(self, startup: Startup, file: UploadFile) -> None:
        original, path = await file_service.save_upload(file)
        try:
            slides = extract_slides(Path(path))
        except ExtractionError as exc:
            file_service.delete_file(str(path))
            raise ValidationAppError(str(exc)) from exc
        old_path = startup.file_path
        startup.file_name = original
        startup.file_path = str(path)
        startup.slides = slides
        if old_path and old_path != str(path):
            file_service.delete_file(old_path)

    async def create(self, data: StartupCreate, file: UploadFile | None, user: User) -> dict:
        if user.role not in (UserRole.student, UserRole.admin):
            raise ForbiddenError("Отправлять стартапы могут только студенты")
        if self.courses.get_assignment(data.assignment_id) is None:
            raise NotFoundError("Задание не найдено")
        startup = Startup(**data.model_dump(), owner_id=user.id, status=StartupStatus.submitted)
        if file is not None and file.filename:
            await self._attach_file(startup, file)
        created = self.repo.add(startup)
        return self.to_out(created, user)

    def update(self, startup_id: int, data: StartupUpdate, user: User) -> dict:
        startup = self.get_for_user(startup_id, user)
        if not self.can_edit(startup, user):
            raise ConflictError("Сейчас этот стартап нельзя изменить")
        for field, value in data.model_dump(exclude_unset=True).items():
            if value is not None:
                setattr(startup, field, value.strip() if isinstance(value, str) else value)
        if startup.status in (StartupStatus.evaluated, StartupStatus.error):
            startup.status = StartupStatus.submitted
        return self.to_out(self.repo.save(startup), user)

    async def replace_file(self, startup_id: int, file: UploadFile, user: User) -> dict:
        startup = self.get_for_user(startup_id, user)
        if not self.can_edit(startup, user):
            raise ConflictError("Сейчас этот стартап нельзя изменить")
        await self._attach_file(startup, file)
        if startup.status in (StartupStatus.evaluated, StartupStatus.error):
            startup.status = StartupStatus.submitted
        return self.to_out(self.repo.save(startup), user)

    def delete(self, startup_id: int, user: User) -> None:
        startup = self.get_for_user(startup_id, user)
        if startup.status == StartupStatus.evaluating:
            raise ConflictError("Нельзя удалить стартап во время оценки")
        if user.role != UserRole.admin and startup.owner_id != user.id:
            raise ForbiddenError("Удалить стартап может только его автор или администратор")
        if user.role != UserRole.admin and startup.status == StartupStatus.reviewed:
            raise ConflictError("Нельзя удалить стартап после проверки преподавателем")
        path = startup.file_path
        self.repo.delete(startup)
        file_service.delete_file(path)

    def file_info(self, startup_id: int, user: User) -> tuple[str, str]:
        startup = self.get_for_user(startup_id, user)
        if not startup.file_path or not Path(startup.file_path).exists():
            raise NotFoundError("Файл не загружен")
        return startup.file_path, startup.file_name or Path(startup.file_path).name
