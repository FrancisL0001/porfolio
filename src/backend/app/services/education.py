from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Education
from app.schemas.education import EducationIn

# Newest first, like a resume. On the same start month, an ongoing program comes first, then the later end.
_DISPLAY_ORDER = (
    Education.start_date.desc(),
    Education.end_date.is_(None).desc(),
    Education.end_date.desc(),
    Education.id.asc(),
)


def list_published(db: Session) -> Sequence[Education]:
    return db.scalars(select(Education).where(Education.published.is_(True)).order_by(*_DISPLAY_ORDER)).all()


def list_all(db: Session) -> Sequence[Education]:
    """Drafts included, in the same order the public sees."""
    return db.scalars(select(Education).order_by(*_DISPLAY_ORDER)).all()


def get(db: Session, education_id: int) -> Education | None:
    return db.get(Education, education_id)


def create(db: Session, data: EducationIn) -> Education:
    education = Education(**data.columns())
    db.add(education)
    db.commit()
    db.refresh(education)
    return education


def replace(db: Session, education: Education, data: EducationIn) -> Education:
    for column, value in data.columns().items():
        setattr(education, column, value)
    db.commit()
    db.refresh(education)
    return education


def delete(db: Session, education: Education) -> None:
    db.delete(education)
    db.commit()
