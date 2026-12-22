from collections.abc import Sequence

from sqlalchemy import select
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


def list_all(db: Session) -> Sequence[Message]:
    """Newest first."""
    return db.scalars(select(Message).order_by(Message.created_at.desc(), Message.id.desc())).all()


def get(db: Session, message_id: int) -> Message | None:
    return db.get(Message, message_id)


def set_read(db: Session, message: Message, read: bool) -> Message:
    message.read = read
    db.commit()
    return message


def delete(db: Session, message: Message) -> None:
    db.delete(message)
    db.commit()
