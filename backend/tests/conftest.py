import os
import tempfile
from io import BytesIO

_tmp = tempfile.mkdtemp(prefix="se-tests-")
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", f"sqlite:///{_tmp}/test.db")
os.environ["UPLOAD_DIR"] = os.path.join(_tmp, "uploads")
os.environ["AI_PROVIDER"] = "mock"
os.environ["JWT_SECRET"] = "test-secret"

import pytest
from fastapi.testclient import TestClient
from pptx import Presentation

from app.ai.rubric import DEFAULT_CRITERIA
from app.core.database import Base, SessionLocal, engine
from app.core.security import hash_password
from app.main import app
from app.models import Assignment, Course, Criterion, User, UserRole

PASSWORD = "Password123"


@pytest.fixture(autouse=True)
def db_schema():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    db = SessionLocal()
    for c in DEFAULT_CRITERIA:
        db.add(Criterion(**{k: c[k] for k in ("key", "name", "description", "weight", "agent_name")}))
    db.commit()
    db.close()
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


@pytest.fixture
def db():
    session = SessionLocal()
    yield session
    session.close()


def make_user(db, email: str, role: UserRole, active: bool = True) -> User:
    user = User(
        email=email,
        full_name=email.split("@")[0].title(),
        password_hash=hash_password(PASSWORD),
        role=role,
        is_active=active,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def login(client, email: str) -> dict:
    response = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.fixture
def users(db):
    return {
        "admin": make_user(db, "admin@test.kz", UserRole.admin),
        "mentor": make_user(db, "mentor@test.kz", UserRole.mentor),
        "mentor2": make_user(db, "mentor2@test.kz", UserRole.mentor),
        "student": make_user(db, "student@test.kz", UserRole.student),
        "student2": make_user(db, "student2@test.kz", UserRole.student),
    }


@pytest.fixture
def headers(client, users):
    return {name: login(client, user.email) for name, user in users.items()}


@pytest.fixture
def assignment(db, users):
    course = Course(title="Стартапы", description="", mentor_id=users["mentor"].id)
    db.add(course)
    db.commit()
    item = Assignment(course_id=course.id, title="Питч-дек", description="")
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


STARTUP_FORM = {
    "title": "EduMentor AI",
    "problem": "Студенты долго ждут обратную связь. Мы провели 30 интервью.",
    "solution": "AI-платформа с MVP и API, аналогов в Казахстане нет.",
    "market": "Рынок EdTech, сегмент вузов, конкуренты Coursera.",
    "business_model": "Подписка B2B для вузов, канал продаж — прямые продажи.",
    "team": "3 разработчика",
    "stage": "mvp",
}


def create_startup(client, headers, assignment_id: int, files=None, **overrides) -> dict:
    data = {**STARTUP_FORM, **overrides, "assignment_id": str(assignment_id)}
    response = client.post("/api/startups", data=data, files=files, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def make_pptx_bytes(slides: list[str]) -> bytes:
    presentation = Presentation()
    layout = presentation.slide_layouts[1]
    for text in slides:
        slide = presentation.slides.add_slide(layout)
        slide.shapes.title.text = text.split(".")[0]
        slide.placeholders[1].text = text
    buffer = BytesIO()
    presentation.save(buffer)
    return buffer.getvalue()
