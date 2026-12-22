"""The production layout: site on https://example.com, API on https://api.example.com, called directly."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.db import get_db
from app.main import create_app

SITE = "https://example.com"


@pytest.mark.parametrize(
    ("given", "expected"),
    [
        ("postgres://u:p@host:5432/db", "postgresql+psycopg://u:p@host:5432/db"),
        ("postgresql://u:p@host:5432/db", "postgresql+psycopg://u:p@host:5432/db"),
        ("postgresql+psycopg://u:p@host/db", "postgresql+psycopg://u:p@host/db"),
        ("sqlite://", "sqlite://"),
    ],
)
def test_database_url_uses_the_installed_driver(given: str, expected: str) -> None:
    assert Settings(_env_file=None, database_url=given).database_url == expected


@pytest.fixture
def prod(settings: Settings, db_session: Session) -> Iterator[TestClient]:
    app = create_app(
        settings.model_copy(
            update={
                "environment": "production",
                "site_origin": SITE,
                "cors_origins": [SITE, "https://www.example.com"],
                "client_ip_header": "x-real-ip",
            }
        )
    )
    app.dependency_overrides[get_db] = lambda: db_session
    # HTTPS, so the client keeps and sends the Secure cookie like a browser would.
    with TestClient(app, base_url="https://api.example.com") as client:
        yield client


def preflight(client: TestClient, origin: str, method: str):
    return client.options(
        "/api/lfs/session",
        headers={
            "origin": origin,
            "access-control-request-method": method,
            "access-control-request-headers": "content-type",
        },
    )


def test_cors_preflight_allows_the_site_with_credentials(prod: TestClient) -> None:
    for method in ("POST", "PUT", "PATCH", "DELETE"):
        response = preflight(prod, SITE, method)
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == SITE
        assert response.headers["access-control-allow-credentials"] == "true"
        assert method in response.headers["access-control-allow-methods"]


def test_cors_ignores_other_origins(prod: TestClient) -> None:
    response = preflight(prod, "https://evil.example", "POST")
    assert "access-control-allow-origin" not in response.headers
    simple = prod.get("/api/projects", headers={"origin": "https://evil.example"})
    assert "access-control-allow-origin" not in simple.headers


def test_admin_flow_from_the_site(prod: TestClient, admin_password: str) -> None:
    site = {"origin": SITE}
    login = prod.post("/api/lfs/session", json={"password": admin_password}, headers=site)
    assert login.status_code == 204
    assert login.headers["access-control-allow-origin"] == SITE
    cookie = login.headers["set-cookie"].lower()
    assert "secure" in cookie and "samesite=strict" in cookie

    assert prod.get("/api/lfs/session", headers=site).status_code == 204
    assert prod.get("/api/lfs/projects", headers=site).status_code == 200
    assert prod.delete("/api/lfs/session", headers=site).status_code == 204
    assert prod.get("/api/lfs/session", headers=site).status_code == 401


def test_admin_writes_from_another_origin_are_refused(prod: TestClient, admin_password: str) -> None:
    response = prod.post("/api/lfs/session", json={"password": admin_password}, headers={"origin": "https://evil.example"})
    assert response.status_code == 403


def test_rate_limits_key_on_the_real_visitor_ip(prod: TestClient, settings: Settings) -> None:
    message = {"name": "Ada", "email": "ada@example.com", "message": "Hello there, let's talk."}
    for _ in range(settings.contact_rate_limit):
        assert prod.post("/api/contact", json=message, headers={"x-real-ip": "203.0.113.1"}).status_code == 201
    assert prod.post("/api/contact", json=message, headers={"x-real-ip": "203.0.113.1"}).status_code == 429
    # Another visitor behind the same edge is unaffected.
    assert prod.post("/api/contact", json=message, headers={"x-real-ip": "198.51.100.7"}).status_code == 201
