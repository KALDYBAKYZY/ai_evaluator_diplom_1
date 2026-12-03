from __future__ import annotations

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError, ValidationAppError
from app.models import User, UserRole
from app.repositories.startup_repository import StartupRepository
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserAdminUpdate


class UserService:
    def __init__(self, db: Session):
        self.db = db
        self.users = UserRepository(db)

    def list(self, q: str | None, role: UserRole | None, page: int, size: int):
        return self.users.list(q, role, page, size)

    def get(self, user_id: int) -> User:
        user = self.users.get(user_id)
        if user is None:
            raise NotFoundError("Пользователь не найден")
        return user

    def update(self, user_id: int, data: UserAdminUpdate, current: User) -> User:
        user = self.get(user_id)
        changes = data.model_dump(exclude_unset=True)
        if user.id == current.id and (
            changes.get("is_active") is False
            or ("role" in changes and changes["role"] != UserRole.admin)
        ):
            raise ValidationAppError("Нельзя заблокировать себя или снять с себя роль администратора")
        for field, value in changes.items():
            if value is not None:
                setattr(user, field, value)
        return self.users.save(user)

    def delete(self, user_id: int, current: User) -> None:
        user = self.get(user_id)
        if user.id == current.id:
            raise ValidationAppError("Нельзя удалить свой аккаунт")
        try:
            self.users.delete(user)
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError(
                "Нельзя удалить пользователя: у него есть курсы или проверки. Заблокируйте его"
            ) from exc

    def stats(self) -> dict:
        return {
            "users_by_role": self.users.count_by_role(),
            "startups_by_status": StartupRepository(self.db).count_by_status(),
        }
