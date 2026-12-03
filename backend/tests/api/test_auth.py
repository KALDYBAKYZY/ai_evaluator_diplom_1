import pytest

from app.models import UserRole
from tests.conftest import PASSWORD, make_user

pytestmark = pytest.mark.auth


def test_register_login_me_logout(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "New@Test.kz", "full_name": "Новый Студент", "password": "Strong123"},
    )
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "new@test.kz"
    assert body["role"] == "student"
    assert "password" not in body and "password_hash" not in body

    login = client.post("/api/auth/login", json={"email": "new@test.kz", "password": "Strong123"})
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/auth/me", headers=headers).json()["email"] == "new@test.kz"
    assert client.post("/api/auth/logout", headers=headers).status_code == 200


def test_register_cannot_choose_admin_role(client):
    response = client.post(
        "/api/auth/register",
        json={"email": "hack@test.kz", "full_name": "Hacker", "password": "Strong123", "role": "admin"},
    )
    assert response.status_code == 201
    assert response.json()["role"] == "student"


def test_register_duplicate_email(client, users):
    response = client.post(
        "/api/auth/register",
        json={"email": "student@test.kz", "full_name": "Копия", "password": "Strong123"},
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "conflict"


def test_register_validation_errors(client):
    response = client.post("/api/auth/register", json={"email": "bad", "full_name": "A", "password": "123"})
    assert response.status_code == 422
    fields = {e["field"] for e in response.json()["error"]["details"]}
    assert {"email", "full_name", "password"} <= fields


def test_login_wrong_password(client, users):
    response = client.post("/api/auth/login", json={"email": "student@test.kz", "password": "Wrong1234"})
    assert response.status_code == 401
    assert response.json()["error"]["message"] == "Неверный email или пароль"


def test_blocked_user_cannot_login(client, db):
    make_user(db, "blocked@test.kz", UserRole.student, active=False)
    response = client.post("/api/auth/login", json={"email": "blocked@test.kz", "password": PASSWORD})
    assert response.status_code == 403


def test_private_endpoint_requires_token(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/startups").status_code == 401
    bad = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid"})
    assert bad.status_code == 401


def test_student_cannot_access_admin(client, headers):
    assert client.get("/api/admin/users", headers=headers["student"]).status_code == 403
    assert client.get("/api/admin/users", headers=headers["mentor"]).status_code == 403
    assert client.get("/api/admin/users", headers=headers["admin"]).status_code == 200


def test_student_cannot_create_course(client, headers):
    response = client.post("/api/courses", json={"title": "Мой курс"}, headers=headers["student"])
    assert response.status_code == 403
