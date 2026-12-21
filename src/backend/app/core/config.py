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

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
