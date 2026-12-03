from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_roles
from app.core.database import get_db
from app.models import User, UserRole
from app.schemas.common import Page, make_page
from app.schemas.course import (
    AssignmentCreate,
    AssignmentOut,
    AssignmentUpdate,
    CourseCreate,
    CourseOut,
    CourseUpdate,
)
from app.services.course_service import CourseService

router = APIRouter(tags=["Courses"])
teachers = require_roles(UserRole.mentor, UserRole.admin)


@router.get("/courses", response_model=Page[CourseOut])
def list_courses(
    q: str | None = Query(default=None, max_length=100),
    mine: bool = False,
    page: int = Query(default=1, ge=1),
    size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    items, total = CourseService(db).list(q, mine, user, page, size)
    return make_page(items, total, page, size)


@router.post("/courses", response_model=CourseOut, status_code=status.HTTP_201_CREATED)
def create_course(data: CourseCreate, db: Session = Depends(get_db), user: User = Depends(teachers)):
    return CourseService(db).create(data, user)


@router.get("/courses/{course_id}", response_model=CourseOut)
def get_course(course_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return CourseService(db).get_out(course_id)


@router.patch("/courses/{course_id}", response_model=CourseOut)
def update_course(
    course_id: int, data: CourseUpdate, db: Session = Depends(get_db), user: User = Depends(teachers)
):
    return CourseService(db).update(course_id, data, user)


@router.delete("/courses/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(course_id: int, db: Session = Depends(get_db), user: User = Depends(teachers)):
    CourseService(db).delete(course_id, user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/courses/{course_id}/assignments", response_model=list[AssignmentOut])
def list_assignments(course_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return CourseService(db).list_assignments(course_id)


@router.post(
    "/courses/{course_id}/assignments", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED
)
def create_assignment(
    course_id: int, data: AssignmentCreate, db: Session = Depends(get_db), user: User = Depends(teachers)
):
    return CourseService(db).create_assignment(course_id, data, user)


@router.get("/assignments/{assignment_id}", response_model=AssignmentOut)
def get_assignment(assignment_id: int, db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return CourseService(db).get_assignment_out(assignment_id)


@router.patch("/assignments/{assignment_id}", response_model=AssignmentOut)
def update_assignment(
    assignment_id: int, data: AssignmentUpdate, db: Session = Depends(get_db), user: User = Depends(teachers)
):
    return CourseService(db).update_assignment(assignment_id, data, user)


@router.delete("/assignments/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(assignment_id: int, db: Session = Depends(get_db), user: User = Depends(teachers)):
    CourseService(db).delete_assignment(assignment_id, user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
