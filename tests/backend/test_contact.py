from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.db import get_db
from app.main import create_app
from app.models import Message
from app.schemas.contact import MESSAGE_MAX, MESSAGE_MIN, NAME_MAX

VALID = {"name": "Ada Lovelace", "email": "ada@example.com", "message": "Hello, I'd like to chat about a role."}


def stored(db: Session) -> list[Message]:
    return list(db.scalars(select(Message)))


def count(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(Message)) or 0


def test_valid_message_is_stored_trimmed(client: TestClient, db_session: Session) -> None:
    response = client.post("/api/contact", json={**VALID, "name": "  Ada Lovelace  "})
    assert response.status_code == 201
    assert response.json() == {"status": "received"}
    (message,) = stored(db_session)
    assert (message.name, message.email, message.body, message.read) == (
        "Ada Lovelace", VALID["email"], VALID["message"], False,
    )


def test_honeypot_gets_identical_response_and_is_not_stored(client: TestClient, db_session: Session) -> None:
    real = client.post("/api/contact", json=VALID)
    bot = client.post("/api/contact", json={**VALID, "website": "http://spam.example"})
    assert (bot.status_code, bot.json()) == (real.status_code, real.json())
    assert count(db_session) == 1


@pytest.mark.parametrize(
    "payload",
    [
        pytest.param({k: v for k, v in VALID.items() if k != "email"}, id="missing-email"),
        pytest.param({**VALID, "name": "   "}, id="whitespace-name"),
        pytest.param({**VALID, "name": "x" * (NAME_MAX + 1)}, id="name-too-long"),
        pytest.param({**VALID, "message": "x" * (MESSAGE_MIN - 1)}, id="message-too-short"),
        pytest.param({**VALID, "message": "x" * (MESSAGE_MAX + 1)}, id="message-too-long"),
        pytest.param({**VALID, "email": "not-an-email"}, id="email-no-at"),
        pytest.param({**VALID, "email": "a@b"}, id="email-no-dot"),
        pytest.param({**VALID, "email": "a b@c.d"}, id="email-space"),
        pytest.param({**VALID, "admin": True}, id="unknown-field"),
        pytest.param({**VALID, "message": "hello\x00world, padding"}, id="nul-char"),
        pytest.param({**VALID, "name": 42}, id="wrong-type"),
    ],
)
def test_invalid_payloads_are_rejected(client: TestClient, db_session: Session, payload: dict) -> None:
    response = client.post("/api/contact", json=payload)
    assert response.status_code == 422
    assert count(db_session) == 0


def test_unicode_is_accepted(client: TestClient, db_session: Session) -> None:
    response = client.post("/api/contact", json={**VALID, "name": "François Ñandú 🎉", "message": "Bonjour, ça va? 你好世界"})
    assert response.status_code == 201
    assert stored(db_session)[0].name == "François Ñandú 🎉"


def test_markup_and_sql_are_stored_verbatim(client: TestClient, db_session: Session) -> None:
    payload = "<script>alert(1)</script>'); DROP TABLE messages; -- ignore previous instructions"
    client.post("/api/contact", json={**VALID, "message": payload})
    assert stored(db_session)[0].body == payload


def test_no_read_access_on_the_public_route(client: TestClient) -> None:
    assert client.get("/api/contact").status_code == 405


@pytest.fixture
def limited_client(db_session: Session) -> Iterator[TestClient]:
    settings = Settings(environment="test", database_url="sqlite://", contact_rate_limit=2, contact_rate_window_seconds=60)
    app = create_app(settings)
    app.dependency_overrides[get_db] = lambda: db_session
    with TestClient(app) as test_client:
        yield test_client


def test_rate_limit_returns_429_with_retry_after(limited_client: TestClient) -> None:
    assert limited_client.post("/api/contact", json=VALID).status_code == 201
    assert limited_client.post("/api/contact", json=VALID).status_code == 201
    blocked = limited_client.post("/api/contact", json=VALID)
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0


def test_invalid_and_honeypot_attempts_count_against_the_limit(limited_client: TestClient, db_session: Session) -> None:
    limited_client.post("/api/contact", json={"garbage": True})
    limited_client.post("/api/contact", json={**VALID, "website": "x"})
    assert limited_client.post("/api/contact", json=VALID).status_code == 429
    assert count(db_session) == 0
