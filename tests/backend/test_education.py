from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Education


def make(db: Session, **overrides) -> Education:
    values = dict(
        institution="Brown University",
        program="Sc.B. Mathematics-Computer Science",
        location=None,
        start_date=date(2023, 9, 1),
        end_date=None,
        notes=[],
        courses=[],
    )
    values.update(overrides)
    row = Education(**values)
    db.add(row)
    db.commit()
    return row


def test_empty_table_returns_empty_list(client: TestClient) -> None:
    response = client.get("/api/education")
    assert response.status_code == 200
    assert response.json() == []


def test_ordered_newest_first_with_ongoing_first_on_same_start(client: TestClient, db_session: Session) -> None:
    make(db_session, program="oldest", start_date=date(2020, 9, 1), end_date=date(2023, 6, 1))
    make(db_session, program="same-start-ended", start_date=date(2025, 1, 1), end_date=date(2025, 4, 1))
    make(db_session, program="same-start-later-end", start_date=date(2025, 1, 1), end_date=date(2025, 8, 1))
    make(db_session, program="same-start-ongoing", start_date=date(2025, 1, 1), end_date=None)
    make(db_session, program="newest", start_date=date(2026, 6, 1))

    programs = [e["program"] for e in client.get("/api/education").json()]
    assert programs == ["newest", "same-start-ongoing", "same-start-later-end", "same-start-ended", "oldest"]


def test_dates_serialized_as_months_and_ongoing_as_null(client: TestClient, db_session: Session) -> None:
    make(db_session, start_date=date(2023, 9, 1), end_date=date(2027, 5, 1))
    make(db_session, start_date=date(2026, 1, 1), end_date=None)

    ongoing, expected = client.get("/api/education").json()
    assert (ongoing["start"], ongoing["end"]) == ("2026-01", None)
    assert (expected["start"], expected["end"]) == ("2023-09", "2027-05")


def test_unpublished_entries_are_never_returned(client: TestClient, db_session: Session) -> None:
    make(db_session, program="visible")
    make(db_session, program="draft", published=False)

    assert [e["program"] for e in client.get("/api/education").json()] == ["visible"]


def test_internal_fields_are_not_exposed(client: TestClient, db_session: Session) -> None:
    make(db_session, notes=["Dean's list"], courses=["CSCI 0300 Fundamentals of Computer Systems"], location="Providence, RI")

    (item,) = client.get("/api/education").json()
    assert set(item) == {"id", "institution", "program", "location", "start", "end", "notes", "courses"}
    assert item["courses"] == ["CSCI 0300 Fundamentals of Computer Systems"]


def test_database_rejects_end_before_start(db_session: Session) -> None:
    with pytest.raises(IntegrityError):
        make(db_session, start_date=date(2026, 5, 1), end_date=date(2026, 1, 1))
