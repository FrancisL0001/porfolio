from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Experience


def list_published(db: Session) -> Sequence[Experience]:
    """Published experiences, oldest first. Ongoing roles sort after ended ones that started the same month."""
    stmt = (
        select(Experience)
        .where(Experience.published.is_(True))
        .order_by(
            Experience.start_date.asc(),
            Experience.end_date.is_(None).asc(),
            Experience.end_date.asc(),
            Experience.id.asc(),
        )
    )
    return db.scalars(stmt).all()
