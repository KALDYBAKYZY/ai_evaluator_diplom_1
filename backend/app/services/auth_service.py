from __future__ import annotations

from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, ForbiddenError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.models import User, UserRole
from app.repositories.user_repository import UserRepository
from app.schemas.user import LoginRequest, RegisterRequest


class AuthService:
    def __init__(self, db: Session):
        self.users = UserRepository(db)

    def register(self, data: RegisterRequest) -> User:
        if self.users.get_by_email(data.email):
            raise ConflictError("Пользователь с таким email уже существует")
        user = User(
            email=data.email.lower(),
            full_name=data.full_name,
            password_hash=hash_password(data.password),
            role=UserRole.student,
        )
        return self.users.add(user)

    def login(self, data: LoginRequest) -> tuple[User, str]:
        user = self.users.get_by_email(data.email)
        if user is None or not verify_password(data.password, user.password_hash):
            raise UnauthorizedError("Неверный email или пароль")
        if not user.is_active:
            raise ForbiddenError("Аккаунт заблокирован. Обратитесь к администратору")
        return user, create_access_token(user.id, user.role.value)
