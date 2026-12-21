from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.core.config import Settings
from app.core.db import get_db
from app.main import create_app


def test_health_reports_ok_when_database_reachable(client: TestClient) -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "database": "ok"}


def test_health_reports_degraded_when_database_unreachable(settings: Settings) -> None:
    class BrokenSession:
        def execute(self, *_args, **_kwargs):
            raise OperationalError("SELECT 1", {}, Exception("connection refused"))

    app = create_app(settings)
    app.dependency_overrides[get_db] = lambda: BrokenSession()
    with TestClient(app) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "degraded", "database": "unavailable"}


def test_unknown_route_returns_json_404(client: TestClient) -> None:
    response = client.get("/api/does-not-exist")
    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")


def test_docs_disabled_in_production() -> None:
    app = create_app(Settings(environment="production", database_url="sqlite://"))
    with TestClient(app) as client:
        assert client.get("/api/docs").status_code == 404
        assert client.get("/api/openapi.json").status_code == 404


def test_docs_available_outside_production(client: TestClient) -> None:
    assert client.get("/api/docs").status_code == 200


def test_cors_origins_parsed_from_comma_separated_env(monkeypatch) -> None:
    monkeypatch.setenv("CORS_ORIGINS", "https://a.dev, https://b.dev,")
    assert Settings(_env_file=None).cors_origins == ["https://a.dev", "https://b.dev"]
