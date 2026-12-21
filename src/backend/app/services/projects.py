from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Project


def list_published(db: Session) -> Sequence[Project]:
    """Published projects in display order: position, then newest start first (undated last), then id."""
    stmt = (
        select(Project)
        .where(Project.published.is_(True))
        .order_by(
            Project.position.asc(),
            Project.start_date.is_(None).asc(),
            Project.start_date.desc(),
            Project.id.asc(),
        )
    )
    return db.scalars(stmt).all()
