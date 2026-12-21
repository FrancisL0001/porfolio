from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Project


def make(db: Session, **overrides) -> Project:
    values = dict(title="Project", summary="Summary", bullets=[], tech=[])
    values.update(overrides)
    row = Project(**values)
    db.add(row)
    db.commit()
    return row


def titles(client: TestClient) -> list[str]:
    return [p["title"] for p in client.get("/api/projects").json()]


def test_empty_table_returns_empty_list(client: TestClient) -> None:
    response = client.get("/api/projects")
    assert response.status_code == 200
    assert response.json() == []


def test_ordered_by_position_first(client: TestClient, db_session: Session) -> None:
    make(db_session, title="third", position=2)
    make(db_session, title="first", position=0)
    make(db_session, title="second", position=1)
    assert titles(client) == ["first", "second", "third"]


def test_same_position_orders_newest_first_with_undated_last(client: TestClient, db_session: Session) -> None:
    make(db_session, title="undated")
    make(db_session, title="older", start_date=date(2025, 1, 1))
    make(db_session, title="newer", start_date=date(2026, 6, 1))
    assert titles(client) == ["newer", "older", "undated"]


def test_unpublished_projects_are_never_returned(client: TestClient, db_session: Session) -> None:
    make(db_session, title="visible")
    make(db_session, title="draft", published=False)
    assert titles(client) == ["visible"]


def test_internal_fields_are_not_exposed(client: TestClient, db_session: Session) -> None:
    make(db_session, position=5)
    (item,) = client.get("/api/projects").json()
    assert set(item) == {
        "id", "title", "summary", "bullets", "tech",
        "repo_url", "demo_url", "image_url", "image_alt", "start", "end",
    }


def test_dates_serialized_as_months_or_null(client: TestClient, db_session: Session) -> None:
    make(db_session, title="dated", start_date=date(2026, 5, 1), end_date=date(2026, 7, 1), position=0)
    make(db_session, title="undated", position=1)
    dated, undated = client.get("/api/projects").json()
    assert (dated["start"], dated["end"]) == ("2026-05", "2026-07")
    assert (undated["start"], undated["end"]) == (None, None)


def test_database_rejects_end_before_start(db_session: Session) -> None:
    with pytest.raises(IntegrityError):
        make(db_session, start_date=date(2026, 5, 1), end_date=date(2026, 1, 1))


def test_database_rejects_image_without_alt_text(db_session: Session) -> None:
    with pytest.raises(IntegrityError):
        make(db_session, image_url="/projects/shot.png", image_alt=None)
