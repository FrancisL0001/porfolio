"""Guards shared by every /api/lfs route."""

from typing import Annotated, NoReturn

from fastapi import Depends, HTTPException, Path, Request, status
from sqlalchemy.orm import Session

from app.core.client_ip import client_ip
from app.core.config import Settings
from app.core.db import get_db
from app.core.rate_limit import RateLimiter
from app.models import AdminSession
from app.services.auth import resolve_session

SESSION_COOKIE = "lfs_session"
COOKIE_PATH = "/api/lfs"  # the browser sends the cookie to admin routes only
UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}

# Primary keys are 32-bit integers: larger ids would make Postgres raise (a 500) instead of a 404.
RecordId = Annotated[int, Path(ge=1, le=2**31 - 1)]


def not_found(kind: str) -> NoReturn:
    raise HTTPException(status.HTTP_404_NOT_FOUND, f"{kind} not found.")


def settings_of(request: Request) -> Settings:
    return request.app.state.settings


def guard_writes(request: Request) -> None:
    """
    Cross-site request defence for state-changing methods, on top of SameSite=Strict:
    the Origin must be trusted, and bodies must be JSON (which a cross-site HTML form cannot send).
    """
    if request.method not in UNSAFE_METHODS:
        return
    settings = settings_of(request)
    trusted = settings.trusted_origins
    # Production without a configured origin fails closed rather than skipping the check.
    if (trusted or settings.is_production) and request.headers.get("origin") not in trusted:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Origin not allowed.")
    if request.method != "DELETE":
        content_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
        if content_type != "application/json":
            raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Expected application/json.")


def limit_login(request: Request) -> None:
    """Per-IP limit, then a global cap. Runs before the (deliberately slow) password check."""
    settings = settings_of(request)
    checks: list[tuple[RateLimiter, str]] = [
        (request.app.state.login_limiter, client_ip(request, settings)),
        (request.app.state.login_global_limiter, "all"),
    ]
    for limiter, key in checks:
        retry_after = limiter.hit(key)
        if retry_after:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "Too many attempts. Try again later.",
                headers={"Retry-After": str(retry_after)},
            )


def require_admin(request: Request, db: Annotated[Session, Depends(get_db)]) -> AdminSession:
    token = request.cookies.get(SESSION_COOKIE)
    session = resolve_session(db, settings_of(request), token) if token else None
    if session is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not signed in.")
    return session
