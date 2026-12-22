import hashlib
from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.lfs.deps import SESSION_COOKIE
from app.core.config import Settings
from app.core.db import get_db
from app.main import create_app
from app.models import AdminSession
from app.schemas.auth import PASSWORD_MAX
from app.services.auth import hash_password, verify_password

SESSION = "/api/lfs/session"
ClientFactory = Callable[..., TestClient]


@pytest.fixture
def make_client(settings: Settings, db_session: Session) -> Iterator[ClientFactory]:
    """A client for an app built with some settings overridden, sharing the test database."""
    clients: list[TestClient] = []

    def factory(**overrides: object) -> TestClient:
        app = create_app(settings.model_copy(update=overrides))
        app.dependency_overrides[get_db] = lambda: db_session
        client = TestClient(app)
        clients.append(client)
        return client

    yield factory
    for client in clients:
        client.close()


def login(client: TestClient, password: str, **headers: str):
    return client.post(SESSION, json={"password": password}, headers=headers)


def sessions(db: Session) -> list[AdminSession]:
    return list(db.scalars(select(AdminSession)))


def age(db: Session, *, created: timedelta = timedelta(0), idle: timedelta = timedelta(0)) -> None:
    """Move every session's timestamps into the past."""
    now = datetime.now(UTC)
    for session in sessions(db):
        session.created_at = now - created
        session.last_seen_at = now - idle
    db.commit()


# --- Password ---------------------------------------------------------------------------


def test_hash_round_trip_and_mismatch() -> None:
    hashed = hash_password("s3cret pass")
    assert "s3cret" not in hashed
    assert verify_password("s3cret pass", hashed)
    assert not verify_password("s3cret pas", hashed)


def test_malformed_hash_is_a_mismatch_not_a_crash() -> None:
    assert not verify_password("anything", "not-an-argon2-hash")


def test_hash_with_dollar_signs_survives_a_dotenv_file(tmp_path: Path) -> None:
    hashed = hash_password("pw")
    env = tmp_path / ".env"
    env.write_text(f"ADMIN_PASSWORD_HASH='{hashed}'\n")
    assert Settings(_env_file=env).admin_password_hash == hashed


def test_hash_password_cli(monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]) -> None:
    from app import hash_password as cli

    answers = iter(["a long enough password", "a long enough password"])
    monkeypatch.setattr(cli.getpass, "getpass", lambda prompt="": next(answers))
    assert cli.main() == 0
    assert verify_password("a long enough password", capsys.readouterr().out.strip())


@pytest.mark.parametrize("answers", [["short", "short"], ["a long enough password", "a different password"]])
def test_hash_password_cli_refuses_short_or_mismatched(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str], answers: list[str]
) -> None:
    from app import hash_password as cli

    it = iter(answers)
    monkeypatch.setattr(cli.getpass, "getpass", lambda prompt="": next(it))
    assert cli.main() == 1
    assert capsys.readouterr().out == ""


# --- Login --------------------------------------------------------------------------------


def test_login_sets_a_hardened_session_cookie(client: TestClient, admin_password: str, settings: Settings) -> None:
    response = login(client, admin_password)
    assert response.status_code == 204
    cookie = response.headers["set-cookie"].lower()
    assert f"{SESSION_COOKIE}=" in cookie
    for attribute in ("httponly", "samesite=strict", "path=/api/lfs", f"max-age={settings.admin_session_max_minutes * 60}"):
        assert attribute in cookie
    assert "secure" not in cookie  # plain http in development and tests


def test_cookie_is_secure_in_production(make_client: ClientFactory, admin_password: str) -> None:
    client = make_client(environment="production", site_origin="https://site.example")
    response = login(client, admin_password, origin="https://site.example")
    assert response.status_code == 204
    assert "secure" in response.headers["set-cookie"].lower()


def test_only_a_hash_of_the_token_is_stored(client: TestClient, db_session: Session, admin_password: str) -> None:
    login(client, admin_password)
    token = client.cookies[SESSION_COOKIE]
    (session,) = sessions(db_session)
    assert session.token_hash == hashlib.sha256(token.encode()).hexdigest()
    assert token not in session.token_hash


def test_wrong_password_is_401_and_creates_nothing(client: TestClient, db_session: Session) -> None:
    response = login(client, "wrong password")
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid password."}
    assert SESSION_COOKIE not in client.cookies
    assert sessions(db_session) == []


@pytest.mark.parametrize(
    "body",
    [
        pytest.param({}, id="missing"),
        pytest.param({"password": ""}, id="blank"),
        pytest.param({"password": "x" * (PASSWORD_MAX + 1)}, id="oversized"),
        pytest.param({"password": 123}, id="wrong-type"),
        pytest.param({"password": "x", "admin": True}, id="unknown-field"),
    ],
)
def test_malformed_login_bodies_are_422(client: TestClient, body: dict) -> None:
    assert client.post(SESSION, json=body).status_code == 422


def test_login_is_503_when_no_hash_is_configured(make_client: ClientFactory, admin_password: str) -> None:
    client = make_client(admin_password_hash=None)
    assert login(client, admin_password).status_code == 503


def test_malformed_configured_hash_rejects_instead_of_crashing(make_client: ClientFactory, admin_password: str) -> None:
    client = make_client(admin_password_hash="garbage")
    assert login(client, admin_password).status_code == 401


def test_login_purges_expired_sessions(client: TestClient, db_session: Session, admin_password: str) -> None:
    login(client, admin_password)
    age(db_session, idle=timedelta(days=1), created=timedelta(days=1))
    login(client, admin_password)
    assert len(sessions(db_session)) == 1


# --- Session check and expiry -------------------------------------------------------------


def test_session_check_requires_a_valid_cookie(client: TestClient, admin_password: str) -> None:
    assert client.get(SESSION).status_code == 401
    login(client, admin_password)
    assert client.get(SESSION).status_code == 204


def test_forged_token_is_rejected(client: TestClient) -> None:
    client.cookies.set(SESSION_COOKIE, "forged-token", path="/api/lfs")
    assert client.get(SESSION).status_code == 401


def test_idle_session_expires_and_is_deleted(
    client: TestClient, db_session: Session, admin_password: str, settings: Settings
) -> None:
    login(client, admin_password)
    age(db_session, idle=timedelta(minutes=settings.admin_session_idle_minutes, seconds=1))
    assert client.get(SESSION).status_code == 401
    assert sessions(db_session) == []


def test_activity_slides_the_idle_window(
    client: TestClient, db_session: Session, admin_password: str, settings: Settings
) -> None:
    login(client, admin_password)
    age(db_session, idle=timedelta(minutes=settings.admin_session_idle_minutes - 1))
    assert client.get(SESSION).status_code == 204
    (session,) = sessions(db_session)
    last_seen = session.last_seen_at if session.last_seen_at.tzinfo else session.last_seen_at.replace(tzinfo=UTC)
    assert datetime.now(UTC) - last_seen < timedelta(minutes=1)


def test_absolute_lifetime_ends_even_an_active_session(
    client: TestClient, db_session: Session, admin_password: str, settings: Settings
) -> None:
    login(client, admin_password)
    age(db_session, created=timedelta(minutes=settings.admin_session_max_minutes, seconds=1))
    assert client.get(SESSION).status_code == 401


# --- Logout -------------------------------------------------------------------------------


def test_logout_ends_the_session_server_side(client: TestClient, db_session: Session, admin_password: str) -> None:
    login(client, admin_password)
    token = client.cookies[SESSION_COOKIE]
    response = client.delete(SESSION)
    assert response.status_code == 204
    assert f'{SESSION_COOKIE}=""' in response.headers["set-cookie"] or "max-age=0" in response.headers["set-cookie"].lower()
    assert sessions(db_session) == []
    # Replaying the old token (e.g. a copied cookie) no longer works.
    client.cookies.set(SESSION_COOKIE, token, path="/api/lfs")
    assert client.get(SESSION).status_code == 401


def test_logout_without_a_session_is_harmless(client: TestClient) -> None:
    assert client.delete(SESSION).status_code == 204


# --- Rate limiting ------------------------------------------------------------------------


def test_login_is_rate_limited_per_client(client: TestClient, admin_password: str, settings: Settings) -> None:
    for _ in range(settings.admin_login_rate_limit):
        assert login(client, "wrong").status_code == 401
    blocked = login(client, admin_password)  # even the right password, once over the limit
    assert blocked.status_code == 429
    assert int(blocked.headers["retry-after"]) > 0


def test_global_cap_applies_across_clients(make_client: ClientFactory) -> None:
    client = make_client(admin_login_global_limit=3, client_ip_header="x-real-ip")
    for i in range(3):
        assert login(client, "wrong", **{"x-real-ip": f"10.0.0.{i}"}).status_code == 401
    assert login(client, "wrong", **{"x-real-ip": "10.0.0.99"}).status_code == 429


# --- Cross-site defences and headers ------------------------------------------------------


def test_untrusted_or_missing_origin_is_refused_when_origins_are_configured(
    make_client: ClientFactory, admin_password: str
) -> None:
    client = make_client(site_origin="https://site.example")
    assert login(client, admin_password, origin="https://evil.example").status_code == 403
    assert login(client, admin_password).status_code == 403
    assert login(client, admin_password, origin="https://site.example").status_code == 204


def test_cors_origins_are_trusted_too(make_client: ClientFactory, admin_password: str) -> None:
    client = make_client(cors_origins=["http://localhost:5173"])
    assert login(client, admin_password, origin="http://localhost:5173").status_code == 204


def test_production_without_a_site_origin_fails_closed(make_client: ClientFactory, admin_password: str) -> None:
    client = make_client(environment="production")
    assert login(client, admin_password, origin="https://anything.example").status_code == 403


def test_refused_origins_do_not_use_up_login_attempts(make_client: ClientFactory, admin_password: str) -> None:
    client = make_client(site_origin="https://site.example", admin_login_rate_limit=1)
    for _ in range(3):
        login(client, admin_password, origin="https://evil.example")
    assert login(client, admin_password, origin="https://site.example").status_code == 204


def test_non_json_bodies_are_refused(client: TestClient, admin_password: str) -> None:
    response = client.post(SESSION, content=f'{{"password": "{admin_password}"}}', headers={"content-type": "text/plain"})
    assert response.status_code == 415
    form = client.post(SESSION, data={"password": admin_password})
    assert form.status_code == 415


def test_admin_responses_are_never_indexed_or_cached(client: TestClient) -> None:
    for response in (client.get(SESSION), client.get("/api/lfs/does-not-exist")):
        assert response.headers["x-robots-tag"] == "noindex"
        assert response.headers["cache-control"] == "no-store"
    assert "x-robots-tag" not in client.get("/api/health").headers
