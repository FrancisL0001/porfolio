from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Education, Experience, Message, Project
from app.schemas.common import BULLET_MAX, BULLETS_MAX, COURSE_MAX, COURSES_MAX, TECH_MAX

EXPERIENCE: dict[str, Any] = {
    "organization": "Acme",
    "role": "Engineer",
    "location": "Remote",
    "start": "2024-01",
    "end": "2024-06",
    "bullets": ["Built things"],
    "tech": ["Python"],
    "published": True,
}
EDUCATION: dict[str, Any] = {
    "institution": "Brown University",
    "program": "Sc.B. Mathematics-Computer Science",
    "location": "Providence, RI",
    "start": "2023-09",
    "end": "2027-05",
    "notes": ["Dean's list"],
    "courses": ["CSCI 0300 Fundamentals of Computer Systems"],
    "published": True,
}
PROJECT: dict[str, Any] = {
    "title": "Widget",
    "summary": "A small widget.",
    "bullets": ["Fast"],
    "tech": ["TypeScript"],
    "repo_url": "https://github.com/example/widget",
    "demo_url": None,
    "image_url": "/projects/widget.png",
    "image_alt": "Widget screenshot",
    "start": "2024-03",
    "end": None,
    "published": True,
}


def count(db: Session, model: type) -> int:
    return db.scalar(select(func.count()).select_from(model)) or 0


def create(admin: TestClient, kind: str, body: dict[str, Any]) -> dict[str, Any]:
    response = admin.post(f"/api/lfs/{kind}", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def add_message(db: Session, name: str = "Ada", read: bool = False) -> Message:
    message = Message(name=name, email=f"{name.lower()}@example.com", body="Hello there!", read=read)
    db.add(message)
    db.commit()
    return message


# --- Every admin route requires a session ---------------------------------------------------

ROUTES = [
    ("GET", "/api/lfs/experiences"),
    ("POST", "/api/lfs/experiences"),
    ("PUT", "/api/lfs/experiences/1"),
    ("DELETE", "/api/lfs/experiences/1"),
    ("GET", "/api/lfs/projects"),
    ("POST", "/api/lfs/projects"),
    ("PUT", "/api/lfs/projects/order"),
    ("PUT", "/api/lfs/projects/1"),
    ("DELETE", "/api/lfs/projects/1"),
    ("GET", "/api/lfs/education"),
    ("POST", "/api/lfs/education"),
    ("PUT", "/api/lfs/education/1"),
    ("DELETE", "/api/lfs/education/1"),
    ("GET", "/api/lfs/messages"),
    ("PATCH", "/api/lfs/messages/1"),
    ("DELETE", "/api/lfs/messages/1"),
]


@pytest.mark.parametrize(("method", "path"), ROUTES)
def test_every_admin_route_rejects_anonymous_requests(client: TestClient, method: str, path: str) -> None:
    response = client.request(method, path, json={} if method in {"POST", "PUT", "PATCH"} else None)
    assert response.status_code == 401


def test_signing_out_revokes_access(admin: TestClient) -> None:
    admin.delete("/api/lfs/session")
    assert admin.get("/api/lfs/projects").status_code == 401


# --- Experiences ----------------------------------------------------------------------------


def test_experience_crud_round_trip(admin: TestClient, db_session: Session) -> None:
    created = create(admin, "experiences", EXPERIENCE)
    assert {k: created[k] for k in EXPERIENCE} == EXPERIENCE
    assert {"id", "created_at", "updated_at"} <= created.keys()

    replaced = admin.put(f"/api/lfs/experiences/{created['id']}", json={**EXPERIENCE, "role": "Lead", "end": None})
    assert replaced.status_code == 200
    assert (replaced.json()["role"], replaced.json()["end"]) == ("Lead", None)
    assert admin.get("/api/lfs/experiences").json()[0]["role"] == "Lead"

    assert admin.delete(f"/api/lfs/experiences/{created['id']}").status_code == 204
    assert count(db_session, Experience) == 0


def test_admin_lists_drafts_but_the_public_does_not(admin: TestClient) -> None:
    draft = create(admin, "experiences", {**EXPERIENCE, "published": False})
    assert [e["id"] for e in admin.get("/api/lfs/experiences").json()] == [draft["id"]]
    assert admin.get("/api/experiences").json() == []

    admin.put(f"/api/lfs/experiences/{draft['id']}", json=EXPERIENCE)
    assert [e["id"] for e in admin.get("/api/experiences").json()] == [draft["id"]]


def test_admin_experiences_follow_the_public_order(admin: TestClient) -> None:
    later = create(admin, "experiences", {**EXPERIENCE, "start": "2025-01", "end": None})
    earlier = create(admin, "experiences", {**EXPERIENCE, "start": "2023-01"})
    assert [e["id"] for e in admin.get("/api/lfs/experiences").json()] == [earlier["id"], later["id"]]


def test_text_is_trimmed_and_blank_optionals_become_null(admin: TestClient) -> None:
    created = create(admin, "experiences", {**EXPERIENCE, "organization": "  Acme  ", "location": "   "})
    assert (created["organization"], created["location"]) == ("Acme", None)


def test_markup_and_sql_are_stored_verbatim(admin: TestClient) -> None:
    hostile = "<script>alert(1)</script>'; DROP TABLE experiences; --"
    created = create(admin, "experiences", {**EXPERIENCE, "role": hostile[:120], "bullets": [hostile]})
    assert created["bullets"] == [hostile]
    assert admin.get("/api/lfs/experiences").json()[0]["bullets"] == [hostile]


@pytest.mark.parametrize(
    "change",
    [
        pytest.param({"admin": True}, id="unknown-field"),
        pytest.param({"organization": None}, id="missing-organization"),
        pytest.param({"role": "   "}, id="blank-role"),
        pytest.param({"role": "x" * 121}, id="role-too-long"),
        pytest.param({"role": "a\x00b"}, id="nul"),
        pytest.param({"start": "2024-13"}, id="month-13"),
        pytest.param({"start": "2024-01-15"}, id="full-date"),
        pytest.param({"start": "202401"}, id="no-dash"),
        pytest.param({"start": 202401}, id="number"),
        pytest.param({"end": "2023-12"}, id="end-before-start"),
        pytest.param({"bullets": ["x"] * (BULLETS_MAX + 1)}, id="too-many-bullets"),
        pytest.param({"bullets": ["x" * (BULLET_MAX + 1)]}, id="bullet-too-long"),
        pytest.param({"bullets": [""]}, id="blank-bullet"),
        pytest.param({"tech": ["x"] * (TECH_MAX + 1)}, id="too-much-tech"),
        pytest.param({"published": None}, id="published-missing"),
    ],
)
def test_invalid_experiences_are_rejected(admin: TestClient, db_session: Session, change: dict) -> None:
    body = {k: v for k, v in {**EXPERIENCE, **change}.items() if v is not None or k in {"end", "location"}}
    assert admin.post("/api/lfs/experiences", json=body).status_code == 422
    assert count(db_session, Experience) == 0


def test_invalid_replacement_leaves_the_record_unchanged(admin: TestClient) -> None:
    created = create(admin, "experiences", EXPERIENCE)
    assert admin.put(f"/api/lfs/experiences/{created['id']}", json={**EXPERIENCE, "end": "2020-01"}).status_code == 422
    assert admin.get("/api/lfs/experiences").json()[0]["end"] == EXPERIENCE["end"]


@pytest.mark.parametrize("kind", ["experiences", "projects", "education", "messages"])
def test_unknown_ids_are_404(admin: TestClient, kind: str) -> None:
    assert admin.delete(f"/api/lfs/{kind}/999").status_code == 404
    body = {"messages": {"read": True}, "experiences": EXPERIENCE, "education": EDUCATION}.get(kind, PROJECT)
    method = "PATCH" if kind == "messages" else "PUT"
    assert admin.request(method, f"/api/lfs/{kind}/999", json=body).status_code == 404


# --- Education ------------------------------------------------------------------------------


def test_education_crud_round_trip(admin: TestClient, db_session: Session) -> None:
    created = create(admin, "education", EDUCATION)
    assert {k: created[k] for k in EDUCATION} == EDUCATION
    assert {"id", "created_at", "updated_at"} <= created.keys()

    body = {**EDUCATION, "program": "Sc.M. Computer Science", "end": None, "courses": []}
    replaced = admin.put(f"/api/lfs/education/{created['id']}", json=body)
    assert replaced.status_code == 200
    assert (replaced.json()["program"], replaced.json()["end"], replaced.json()["courses"]) == (
        "Sc.M. Computer Science",
        None,
        [],
    )

    assert admin.delete(f"/api/lfs/education/{created['id']}").status_code == 204
    assert count(db_session, Education) == 0


def test_education_drafts_are_admin_only_and_order_matches_public(admin: TestClient) -> None:
    older = create(admin, "education", {**EDUCATION, "start": "2020-09", "end": "2023-06"})
    newer = create(admin, "education", {**EDUCATION, "start": "2026-06", "end": None})
    draft = create(admin, "education", {**EDUCATION, "published": False})
    assert [e["id"] for e in admin.get("/api/lfs/education").json()] == [newer["id"], draft["id"], older["id"]]
    assert [e["id"] for e in admin.get("/api/education").json()] == [newer["id"], older["id"]]


@pytest.mark.parametrize(
    "change",
    [
        pytest.param({"admin": True}, id="unknown-field"),
        pytest.param({"institution": None}, id="missing-institution"),
        pytest.param({"program": "   "}, id="blank-program"),
        pytest.param({"program": "x" * 161}, id="program-too-long"),
        pytest.param({"institution": "a\x00b"}, id="nul"),
        pytest.param({"start": "2024-13"}, id="month-13"),
        pytest.param({"end": "2023-08"}, id="end-before-start"),
        pytest.param({"notes": ["x"] * (BULLETS_MAX + 1)}, id="too-many-notes"),
        pytest.param({"notes": ["x" * (BULLET_MAX + 1)]}, id="note-too-long"),
        pytest.param({"courses": ["x"] * (COURSES_MAX + 1)}, id="too-many-courses"),
        pytest.param({"courses": ["x" * (COURSE_MAX + 1)]}, id="course-too-long"),
        pytest.param({"courses": [" "]}, id="blank-course"),
        pytest.param({"published": None}, id="published-missing"),
    ],
)
def test_invalid_education_is_rejected(admin: TestClient, db_session: Session, change: dict) -> None:
    body = {k: v for k, v in {**EDUCATION, **change}.items() if v is not None or k in {"end", "location"}}
    assert admin.post("/api/lfs/education", json=body).status_code == 422
    assert count(db_session, Education) == 0


@pytest.mark.parametrize("bad_id", ["abc", "0", "-1", str(2**31), "1.5"])
def test_malformed_or_out_of_range_ids_are_422(admin: TestClient, bad_id: str) -> None:
    assert admin.delete(f"/api/lfs/experiences/{bad_id}").status_code == 422


# --- Projects -------------------------------------------------------------------------------


def test_project_crud_round_trip(admin: TestClient, db_session: Session) -> None:
    created = create(admin, "projects", PROJECT)
    assert {k: created[k] for k in PROJECT} == PROJECT
    assert created["position"] == 0

    replaced = admin.put(
        f"/api/lfs/projects/{created['id']}", json={**PROJECT, "image_url": None, "image_alt": None, "demo_url": "http://demo.example"}
    )
    assert replaced.status_code == 200
    assert (replaced.json()["image_url"], replaced.json()["demo_url"]) == (None, "http://demo.example")
    assert replaced.json()["position"] == 0  # replacing does not move it

    assert admin.delete(f"/api/lfs/projects/{created['id']}").status_code == 204
    assert count(db_session, Project) == 0


def test_new_projects_go_last(admin: TestClient) -> None:
    positions = [create(admin, "projects", {**PROJECT, "title": t})["position"] for t in "abc"]
    assert positions == [0, 1, 2]


@pytest.mark.parametrize(
    "change",
    [
        pytest.param({"repo_url": "javascript:alert(1)"}, id="javascript-link"),
        pytest.param({"demo_url": "ftp://example.com"}, id="ftp-link"),
        pytest.param({"repo_url": "github.com/x"}, id="relative-link"),
        pytest.param({"repo_url": "https://exa mple.com"}, id="space-in-link"),
        pytest.param({"image_url": "//evil.example/x.png"}, id="protocol-relative-image"),
        pytest.param({"image_url": "javascript:alert(1)"}, id="javascript-image"),
        pytest.param({"image_alt": None}, id="image-without-alt"),
        pytest.param({"summary": "x" * 281}, id="summary-too-long"),
        pytest.param({"position": 3}, id="position-not-settable-here"),
        pytest.param({"start": "2024-05", "end": "2024-04"}, id="end-before-start"),
    ],
)
def test_invalid_projects_are_rejected(admin: TestClient, db_session: Session, change: dict) -> None:
    assert admin.post("/api/lfs/projects", json={**PROJECT, **change}).status_code == 422
    assert count(db_session, Project) == 0


def test_project_accepts_undated_and_absolute_image(admin: TestClient) -> None:
    created = create(admin, "projects", {**PROJECT, "start": None, "image_url": "https://cdn.example/x.png"})
    assert (created["start"], created["image_url"]) == (None, "https://cdn.example/x.png")


def test_reorder_sets_the_public_order(admin: TestClient) -> None:
    a, b, c = (create(admin, "projects", {**PROJECT, "title": t})["id"] for t in "abc")
    response = admin.put("/api/lfs/projects/order", json={"ids": [c, a, b]})
    assert response.status_code == 200
    assert [p["id"] for p in response.json()] == [c, a, b]
    assert [p["id"] for p in admin.get("/api/projects").json()] == [c, a, b]


@pytest.mark.parametrize(
    "ids",
    [
        pytest.param(lambda a, b, c: [a, b], id="missing"),
        pytest.param(lambda a, b, c: [a, b, c, c], id="duplicate"),
        pytest.param(lambda a, b, c: [a, b, c, 999], id="unknown"),
        pytest.param(lambda a, b, c: [], id="empty"),
    ],
)
def test_partial_or_stale_orders_are_rejected(admin: TestClient, ids) -> None:
    a, b, c = (create(admin, "projects", {**PROJECT, "title": t})["id"] for t in "abc")
    assert admin.put("/api/lfs/projects/order", json={"ids": ids(a, b, c)}).status_code == 422
    assert [p["id"] for p in admin.get("/api/lfs/projects").json()] == [a, b, c]


# --- Messages -------------------------------------------------------------------------------


def test_messages_are_listed_newest_first(admin: TestClient, db_session: Session) -> None:
    first, second = add_message(db_session, "Ada"), add_message(db_session, "Grace")
    listed = admin.get("/api/lfs/messages").json()
    assert [m["id"] for m in listed] == [second.id, first.id]
    assert set(listed[0]) == {"id", "name", "email", "body", "read", "created_at"}


def test_message_read_toggle_and_delete(admin: TestClient, db_session: Session) -> None:
    message = add_message(db_session)
    assert admin.patch(f"/api/lfs/messages/{message.id}", json={"read": True}).json()["read"] is True
    assert admin.patch(f"/api/lfs/messages/{message.id}", json={"read": False}).json()["read"] is False
    assert admin.delete(f"/api/lfs/messages/{message.id}").status_code == 204
    assert count(db_session, Message) == 0


@pytest.mark.parametrize("body", [{}, {"read": "maybe"}, {"read": True, "body": "edited"}])
def test_messages_only_accept_the_read_flag(admin: TestClient, db_session: Session, body: dict) -> None:
    message = add_message(db_session)
    assert admin.patch(f"/api/lfs/messages/{message.id}", json=body).status_code == 422
    db_session.refresh(message)
    assert (message.read, message.body) == (False, "Hello there!")
