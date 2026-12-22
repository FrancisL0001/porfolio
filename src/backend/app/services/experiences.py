from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Experience
from app.schemas.experience import ExperienceIn

# Oldest first. Ongoing roles sort after ended ones that started the same month.
_DISPLAY_ORDER = (
    Experience.start_date.asc(),
    Experience.end_date.is_(None).asc(),
    Experience.end_date.asc(),
    Experience.id.asc(),
)


def list_published(db: Session) -> Sequence[Experience]:
    return db.scalars(select(Experience).where(Experience.published.is_(True)).order_by(*_DISPLAY_ORDER)).all()


def list_all(db: Session) -> Sequence[Experience]:
    """Drafts included, in the same order the public sees."""
    return db.scalars(select(Experience).order_by(*_DISPLAY_ORDER)).all()


def get(db: Session, experience_id: int) -> Experience | None:
    return db.get(Experience, experience_id)


def create(db: Session, data: ExperienceIn) -> Experience:
    experience = Experience(**data.columns())
    db.add(experience)
    db.commit()
    db.refresh(experience)
    return experience


def replace(db: Session, experience: Experience, data: ExperienceIn) -> Experience:
    for column, value in data.columns().items():
        setattr(experience, column, value)
    db.commit()
    db.refresh(experience)
    return experience


def delete(db: Session, experience: Experience) -> None:
    db.delete(experience)
    db.commit()
