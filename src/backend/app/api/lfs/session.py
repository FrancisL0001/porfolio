from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.api.lfs.deps import COOKIE_PATH, SESSION_COOKIE, limit_login, require_admin, settings_of
from app.core.db import get_db
from app.schemas.auth import LoginIn
from app.services import auth

router = APIRouter(prefix="/session")


@router.post("", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(limit_login)])
def login(credentials: LoginIn, request: Request, response: Response, db: Annotated[Session, Depends(get_db)]) -> None:
    settings = settings_of(request)
    if not settings.admin_password_hash:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Admin login is not configured.")
    if not auth.verify_password(credentials.password, settings.admin_password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid password.")
    response.set_cookie(
        SESSION_COOKIE,
        auth.create_session(db, settings),
        max_age=settings.admin_session_max_minutes * 60,
        path=COOKIE_PATH,
        httponly=True,
        secure=settings.is_production,
        samesite="strict",
    )


@router.get("", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def whoami() -> None:
    """204 while signed in, 401 otherwise."""


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def logout(request: Request, response: Response, db: Annotated[Session, Depends(get_db)]) -> None:
    """Idempotent: always clears the cookie, and ends the server-side session if there is one."""
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        auth.end_session(db, token)
    settings = settings_of(request)
    response.delete_cookie(
        SESSION_COOKIE, path=COOKIE_PATH, httponly=True, secure=settings.is_production, samesite="strict"
    )
