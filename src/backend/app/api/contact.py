from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.core.client_ip import client_ip
from app.core.db import get_db
from app.core.rate_limit import RateLimiter
from app.schemas.contact import ContactAck, ContactIn
from app.services import messages

router = APIRouter(prefix="/contact", tags=["contact"])


def enforce_rate_limit(request: Request) -> None:
    """Runs before body validation, so invalid and honeypot attempts count against the limit too."""
    limiter: RateLimiter = request.app.state.contact_limiter
    retry_after = limiter.hit(client_ip(request, request.app.state.settings))
    if retry_after:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many messages. Try again later.",
            headers={"Retry-After": str(retry_after)},
        )


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=ContactAck,
    dependencies=[Depends(enforce_rate_limit)],
)
def submit(submission: ContactIn, db: Annotated[Session, Depends(get_db)]) -> ContactAck:
    # Same response whether stored or dropped, so bots learn nothing from the honeypot.
    messages.receive(db, submission)
    return ContactAck()
