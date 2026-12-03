from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models import StartupStage, StartupStatus, User
from app.repositories.startup_repository import StartupFilters
from app.schemas.common import Page, make_page
from app.schemas.startup import StartupCreate, StartupListItem, StartupOut, StartupUpdate
from app.services.startup_service import StartupService

router = APIRouter(prefix="/startups", tags=["Startups"])


@router.get("", response_model=Page[StartupListItem])
def list_startups(
    q: str | None = Query(default=None, max_length=100),
    status_filter: StartupStatus | None = Query(default=None, alias="status"),
    stage: StartupStage | None = None,
    assignment_id: int | None = None,
    course_id: int | None = None,
    sort: str = Query(default="created_at", pattern="^(created_at|updated_at|title|status)$"),
    order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    filters = StartupFilters(
        q=q,
        status=status_filter,
        stage=stage,
        assignment_id=assignment_id,
        course_id=course_id,
        sort=sort,
        order=order,
    )
    items, total = StartupService(db).list(filters, user, page, size)
    return make_page(items, total, page, size)


@router.post("", response_model=StartupOut, status_code=status.HTTP_201_CREATED)
async def create_startup(
    assignment_id: int = Form(...),
    title: str = Form(...),
    problem: str = Form(...),
    solution: str = Form(...),
    market: str = Form(""),
    business_model: str = Form(""),
    team: str = Form(""),
    stage: StartupStage = Form(StartupStage.idea),
    file: UploadFile | None = File(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    data = StartupCreate(
        assignment_id=assignment_id,
        title=title,
        problem=problem,
        solution=solution,
        market=market,
        business_model=business_model,
        team=team,
        stage=stage,
    )
    return await StartupService(db).create(data, file, user)


@router.get("/{startup_id}", response_model=StartupOut)
def get_startup(startup_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    service = StartupService(db)
    return service.to_out(service.get_for_user(startup_id, user), user)


@router.patch("/{startup_id}", response_model=StartupOut)
def update_startup(
    startup_id: int, data: StartupUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    return StartupService(db).update(startup_id, data, user)


@router.put("/{startup_id}/file", response_model=StartupOut)
async def replace_file(
    startup_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return await StartupService(db).replace_file(startup_id, file, user)


@router.get("/{startup_id}/file")
def download_file(startup_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    path, name = StartupService(db).file_info(startup_id, user)
    return FileResponse(path, filename=name)


@router.delete("/{startup_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_startup(startup_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    StartupService(db).delete(startup_id, user)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
