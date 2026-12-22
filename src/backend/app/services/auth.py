"""Admin authentication: password check and server-side sessions."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from sqlalchemy import delete, or_, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models import AdminSession

_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return _hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    """False on mismatch and on a malformed hash: a bad env value must not become a 500."""
    try:
        return _hasher.verify(password_hash, password)
    except (VerificationError, InvalidHashError):
        return False


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _utc(value: datetime) -> datetime:
    # SQLite hands back naive datetimes even for timezone-aware columns; all ours are UTC.
    return value if value.tzinfo else value.replace(tzinfo=UTC)


def _cutoffs(settings: Settings, now: datetime) -> tuple[datetime, datetime]:
    """Sessions created before the first, or idle since before the second, are expired."""
    return (
        now - timedelta(minutes=settings.admin_session_max_minutes),
        now - timedelta(minutes=settings.admin_session_idle_minutes),
    )


def create_session(db: Session, settings: Settings, now: datetime | None = None) -> str:
    """Start a session and return its raw token (for the cookie only). Purges expired sessions."""
    now = now or datetime.now(UTC)
    created_cutoff, idle_cutoff = _cutoffs(settings, now)
    db.execute(
        delete(AdminSession).where(
            or_(AdminSession.created_at < created_cutoff, AdminSession.last_seen_at < idle_cutoff)
        )
    )
    token = secrets.token_urlsafe(32)
    db.add(AdminSession(token_hash=_digest(token), created_at=now, last_seen_at=now))
    db.commit()
    return token


def resolve_session(db: Session, settings: Settings, token: str, now: datetime | None = None) -> AdminSession | None:
    """The live session for this token, with its idle window extended; None if unknown or expired."""
    now = now or datetime.now(UTC)
    session = db.scalar(select(AdminSession).where(AdminSession.token_hash == _digest(token)))
    if session is None:
        return None
    created_cutoff, idle_cutoff = _cutoffs(settings, now)
    if _utc(session.created_at) < created_cutoff or _utc(session.last_seen_at) < idle_cutoff:
        db.delete(session)
        db.commit()
        return None
    session.last_seen_at = now
    db.commit()
    return session


def end_session(db: Session, token: str) -> None:
    db.execute(delete(AdminSession).where(AdminSession.token_hash == _digest(token)))
    db.commit()
