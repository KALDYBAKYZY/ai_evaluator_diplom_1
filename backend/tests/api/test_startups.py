import pytest

from tests.conftest import create_startup, make_pptx_bytes

pytestmark = pytest.mark.api


def test_startup_crud_flow(client, headers, assignment):
    startup = create_startup(client, headers["student"], assignment.id)
    assert startup["status"] == "submitted"
    assert startup["can_edit"] is True

    fetched = client.get(f"/api/startups/{startup['id']}", headers=headers["student"])
    assert fetched.status_code == 200
    assert fetched.json()["assignment_title"] == "Питч-дек"

    updated = client.patch(
        f"/api/startups/{startup['id']}", json={"title": "EduMentor 2.0"}, headers=headers["student"]
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "EduMentor 2.0"

    deleted = client.delete(f"/api/startups/{startup['id']}", headers=headers["student"])
    assert deleted.status_code == 204
    assert client.get(f"/api/startups/{startup['id']}", headers=headers["student"]).status_code == 404


def test_startup_validation(client, headers, assignment):
    response = client.post(
        "/api/startups",
        data={"assignment_id": str(assignment.id), "title": "AB", "problem": "коротко", "solution": "x"},
        headers=headers["student"],
    )
    assert response.status_code == 422
    fields = {e["field"] for e in response.json()["error"]["details"]}
    assert {"title", "problem", "solution"} <= fields


def test_startup_for_missing_assignment(client, headers):
    data = {
        "assignment_id": "999",
        "title": "Test",
        "problem": "Достаточно длинная проблема",
        "solution": "Достаточно длинное решение",
    }
    assert client.post("/api/startups", data=data, headers=headers["student"]).status_code == 404


def test_students_see_only_own_startups(client, headers, assignment):
    mine = create_startup(client, headers["student"], assignment.id)
    create_startup(client, headers["student2"], assignment.id, title="Чужой проект")
    listing = client.get("/api/startups", headers=headers["student"]).json()
    assert listing["total"] == 1
    assert client.get(f"/api/startups/{mine['id']}", headers=headers["student2"]).status_code == 403
    assert client.delete(f"/api/startups/{mine['id']}", headers=headers["student2"]).status_code == 403


def test_mentor_sees_only_own_course_startups(client, headers, assignment):
    create_startup(client, headers["student"], assignment.id)
    assert client.get("/api/startups", headers=headers["mentor"]).json()["total"] == 1
    assert client.get("/api/startups", headers=headers["mentor2"]).json()["total"] == 0


def test_search_filter_sort_pagination(client, headers, assignment):
    for title in ["Альфа", "Бета", "Гамма"]:
        create_startup(client, headers["student"], assignment.id, title=title)
    page = client.get("/api/startups?size=2&page=1&sort=title&order=asc", headers=headers["admin"]).json()
    assert page["total"] == 3
    assert page["pages"] == 2
    assert [i["title"] for i in page["items"]] == ["Альфа", "Бета"]
    found = client.get("/api/startups?q=гам", headers=headers["admin"]).json()
    assert [i["title"] for i in found["items"]] == ["Гамма"]
    by_status = client.get("/api/startups?status=reviewed", headers=headers["admin"]).json()
    assert by_status["total"] == 0
    bad_sort = client.get("/api/startups?sort=password", headers=headers["admin"])
    assert bad_sort.status_code == 422


def test_upload_pptx_extracts_slides(client, headers, assignment):
    content = make_pptx_bytes(["Проблема. Нет обратной связи", "Финансы. Цена 5000 тенге"])
    startup = create_startup(
        client,
        headers["student"],
        assignment.id,
        files={"file": ("deck.pptx", content, "application/vnd.openxmlformats-officedocument.presentationml.presentation")},
    )
    assert startup["file_name"] == "deck.pptx"
    assert startup["slides_count"] == 2
    download = client.get(f"/api/startups/{startup['id']}/file", headers=headers["student"])
    assert download.status_code == 200


def test_upload_rejects_fake_file(client, headers, assignment):
    data = {
        "assignment_id": str(assignment.id),
        "title": "Test",
        "problem": "Достаточно длинная проблема",
        "solution": "Достаточно длинное решение",
    }
    response = client.post(
        "/api/startups",
        data=data,
        files={"file": ("virus.pdf", b"not a pdf at all", "application/pdf")},
        headers=headers["student"],
    )
    assert response.status_code == 422
    exe = client.post(
        "/api/startups", data=data, files={"file": ("a.exe", b"MZ", "application/octet-stream")}, headers=headers["student"]
    )
    assert exe.status_code == 422
