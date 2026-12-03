import pytest

pytestmark = pytest.mark.api


def test_course_and_assignment_crud(client, headers):
    created = client.post(
        "/api/courses", json={"title": "  Стартап-курс  ", "description": "Описание"}, headers=headers["mentor"]
    )
    assert created.status_code == 201
    course = created.json()
    assert course["title"] == "Стартап-курс"

    listing = client.get("/api/courses?q=стартап", headers=headers["student"]).json()
    assert listing["total"] == 1

    other = client.patch(f"/api/courses/{course['id']}", json={"title": "Чужой"}, headers=headers["mentor2"])
    assert other.status_code == 403

    updated = client.patch(f"/api/courses/{course['id']}", json={"title": "Новый курс"}, headers=headers["mentor"])
    assert updated.json()["title"] == "Новый курс"

    a = client.post(
        f"/api/courses/{course['id']}/assignments", json={"title": "Задание 1"}, headers=headers["mentor"]
    )
    assert a.status_code == 201
    assignments = client.get(f"/api/courses/{course['id']}/assignments", headers=headers["student"]).json()
    assert len(assignments) == 1

    assert client.delete(f"/api/assignments/{a.json()['id']}", headers=headers["mentor"]).status_code == 204
    assert client.delete(f"/api/courses/{course['id']}", headers=headers["mentor"]).status_code == 204
    assert client.get(f"/api/courses/{course['id']}", headers=headers["mentor"]).status_code == 404


def test_admin_manages_users(client, headers, users):
    listing = client.get("/api/admin/users?role=student", headers=headers["admin"]).json()
    assert listing["total"] == 2

    student_id = users["student"].id
    blocked = client.patch(f"/api/admin/users/{student_id}", json={"is_active": False}, headers=headers["admin"])
    assert blocked.json()["is_active"] is False
    assert client.get("/api/auth/me", headers=headers["student"]).status_code == 403

    promoted = client.patch(f"/api/admin/users/{student_id}", json={"role": "mentor"}, headers=headers["admin"])
    assert promoted.json()["role"] == "mentor"


def test_admin_cannot_block_self(client, headers, users):
    response = client.patch(
        f"/api/admin/users/{users['admin'].id}", json={"is_active": False}, headers=headers["admin"]
    )
    assert response.status_code == 422


def test_delete_mentor_with_courses_is_conflict(client, headers, users, assignment):
    response = client.delete(f"/api/admin/users/{users['mentor'].id}", headers=headers["admin"])
    assert response.status_code == 409
