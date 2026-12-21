from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Experience


def make(db: Session, **overrides) -> Experience:
    values = dict(
        organization="Org",
        role="Role",
        location=None,
        start_date=date(2026, 1, 1),
        end_date=None,
        bullets=[],
        tech=[],
    )
    values.update(overrides)
    row = Experience(**values)
    db.add(row)
    db.commit()
    return row


def test_empty_table_returns_empty_list(client: TestClient) -> None:
    response = client.get("/api/experiences")
    assert response.status_code == 200
    assert response.json() == []


def test_ordered_oldest_first_with_ongoing_after_ended_on_same_start(client: TestClient, db_session: Session) -> None:
    make(db_session, role="newest", start_date=date(2026, 9, 1))
    make(db_session, role="same-start-ongoing", start_date=date(2025, 1, 1), end_date=None)
    make(db_session, role="same-start-ended", start_date=date(2025, 1, 1), end_date=date(2025, 6, 1))
    make(db_session, role="oldest", start_date=date(2024, 5, 1), end_date=date(2024, 8, 1))

    roles = [e["role"] for e in client.get("/api/experiences").json()]
    assert roles == ["oldest", "same-start-ended", "same-start-ongoing", "newest"]


def test_dates_serialized_as_months_and_ongoing_as_null(client: TestClient, db_session: Session) -> None:
    make(db_session, start_date=date(2026, 5, 1), end_date=date(2026, 8, 1))
    make(db_session, start_date=date(2026, 12, 1), end_date=None)

    ended, ongoing = client.get("/api/experiences").json()
    assert (ended["start"], ended["end"]) == ("2026-05", "2026-08")
    assert (ongoing["start"], ongoing["end"]) == ("2026-12", None)


def test_unpublished_entries_are_never_returned(client: TestClient, db_session: Session) -> None:
    make(db_session, role="visible")
    make(db_session, role="draft", published=False)

    roles = [e["role"] for e in client.get("/api/experiences").json()]
    assert roles == ["visible"]


def test_internal_fields_are_not_exposed(client: TestClient, db_session: Session) -> None:
    make(db_session, bullets=["did a thing"], tech=["Python"], location="Providence, RI")

    (item,) = client.get("/api/experiences").json()
    assert set(item) == {"id", "organization", "role", "location", "start", "end", "bullets", "tech"}


def test_markup_in_content_is_returned_as_inert_text(client: TestClient, db_session: Session) -> None:
    payload = "<script>alert(1)</script> '; DROP TABLE experiences; --"
    make(db_session, role=payload, bullets=[payload])

    (item,) = client.get("/api/experiences").json()
    assert item["role"] == payload
    assert item["bullets"] == [payload]


def test_database_rejects_end_before_start(db_session: Session) -> None:
    with pytest.raises(IntegrityError):
        make(db_session, start_date=date(2026, 5, 1), end_date=date(2026, 1, 1))
