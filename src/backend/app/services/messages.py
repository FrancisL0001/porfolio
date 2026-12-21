from sqlalchemy.orm import Session

from app.models import Message
from app.schemas.contact import ContactIn


def receive(db: Session, submission: ContactIn) -> Message | None:
    """Store a contact submission. Honeypot hits are dropped silently and return None."""
    if submission.website:
        return None
    message = Message(name=submission.name, email=submission.email, body=submission.message)
    db.add(message)
    db.commit()
    return message
