from functools import lru_cache
from typing import Annotated, Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration, read from environment variables (and .env in development)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["development", "test", "production"] = "development"
    database_url: str = "postgresql+psycopg://portfolio:portfolio@localhost:5433/portfolio"
    cors_origins: Annotated[list[str], NoDecode] = []

    # Contact form abuse protection.
    contact_rate_limit: int = 5
    contact_rate_window_seconds: int = 3600
    # Header carrying the real client IP when behind a trusted proxy (e.g. "x-real-ip").
    # Leave unset unless the proxy overwrites it: a client-controlled header lets anyone dodge the limit.
    client_ip_header: str | None = None

    # Admin panel (/lfs). Generate the hash with `python -m app.hash_password`; unset disables login.
    admin_password_hash: str | None = None
    admin_session_idle_minutes: int = 60
    admin_session_max_minutes: int = 120
    admin_login_rate_limit: int = 5  # attempts per client IP...
    admin_login_rate_window_seconds: int = 900  # ...per 15 minutes
    admin_login_global_limit: int = 30  # attempts from everyone combined...
    admin_login_global_window_seconds: int = 3600  # ...per hour
    # Public origin of the site (e.g. https://example.com). Admin writes must come from it
    # (or from CORS_ORIGINS). Required in production: without it admin writes are refused.
    site_origin: str | None = None

    @field_validator("database_url")
    @classmethod
    def _psycopg_driver(cls, value: str) -> str:
        # Railway (and most hosts) hand out postgres:// or postgresql:// URLs, which SQLAlchemy
        # would map to psycopg2. We ship psycopg 3, so name its driver explicitly.
        for prefix in ("postgres://", "postgresql://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value.removeprefix(prefix)
        return value

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def trusted_origins(self) -> set[str]:
        origins = set(self.cors_origins)
        if self.site_origin:
            origins.add(self.site_origin.rstrip("/"))
        return origins


@lru_cache
def get_settings() -> Settings:
    return Settings()
