from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.core.database import get_db
from app.models import User, UserRole
from app.schemas.common import Page, make_page
from app.schemas.user import UserAdminUpdate, UserOut
from app.services.user_service import UserService

router = APIRouter(prefix="/admin", tags=["Admin"])
admin_only = require_roles(UserRole.admin)


@router.get("/users", response_model=Page[UserOut])
def list_users(
    q: str | None = Query(default=None, max_length=100),
    role: UserRole | None = None,
    page: int = Query(default=1, ge=1),
    size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(admin_only),
):
    items, total = UserService(db).list(q, role, page, size)
    return make_page(items, total, page, size)


@router.patch("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    data: UserAdminUpdate,
    db: Session = Depends(get_db),
    current: User = Depends(admin_only),
):
    return UserService(db).update(user_id, data, current)


@router.delete("/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, db: Session = Depends(get_db), current: User = Depends(admin_only)):
    UserService(db).delete(user_id, current)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/stats")
def stats(db: Session = Depends(get_db), _: User = Depends(admin_only)):
    return UserService(db).stats()
