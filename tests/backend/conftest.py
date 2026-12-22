from collections.abc import Iterator

import pytest
from argon2 import PasswordHasher
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import Settings
from app.core.db import get_db
from app.main import create_app
from app.models import Base  # importing the package registers every model

ADMIN_PASSWORD = "correct horse battery staple"
# Cheap parameters keep tests fast; verification reads them from the hash itself.
ADMIN_PASSWORD_HASH = PasswordHasher(time_cost=1, memory_cost=8, parallelism=1).hash(ADMIN_PASSWORD)


@pytest.fixture
def admin_password() -> str:
    return ADMIN_PASSWORD


@pytest.fixture
def settings() -> Settings:
    return Settings(
        environment="test", database_url="sqlite://", cors_origins=[], admin_password_hash=ADMIN_PASSWORD_HASH
    )


@pytest.fixture
def db_session() -> Iterator[Session]:
    """Fresh in-memory SQLite database per test."""
    engine = create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, expire_on_commit=False)()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture
def client(settings: Settings, db_session: Session) -> Iterator[TestClient]:
    app = create_app(settings)
    app.dependency_overrides[get_db] = lambda: db_session
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def admin(client: TestClient, admin_password: str) -> TestClient:
    """The test client, signed in to the admin API."""
    assert client.post("/api/lfs/session", json={"password": admin_password}).status_code == 204
    return client
