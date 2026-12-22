from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Project
from app.schemas.project import ProjectIn

# Manual position first, then newest start first (undated last), then id.
_DISPLAY_ORDER = (
    Project.position.asc(),
    Project.start_date.is_(None).asc(),
    Project.start_date.desc(),
    Project.id.asc(),
)


def list_published(db: Session) -> Sequence[Project]:
    return db.scalars(select(Project).where(Project.published.is_(True)).order_by(*_DISPLAY_ORDER)).all()


def list_all(db: Session) -> Sequence[Project]:
    """Drafts included, in the same order the public sees."""
    return db.scalars(select(Project).order_by(*_DISPLAY_ORDER)).all()


def get(db: Session, project_id: int) -> Project | None:
    return db.get(Project, project_id)


def create(db: Session, data: ProjectIn) -> Project:
    """New projects go to the end of the order."""
    last = db.scalar(select(func.max(Project.position)))
    project = Project(**data.columns(), position=0 if last is None else last + 1)
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


def replace(db: Session, project: Project, data: ProjectIn) -> Project:
    for column, value in data.columns().items():
        setattr(project, column, value)
    db.commit()
    db.refresh(project)
    return project


def delete(db: Session, project: Project) -> None:
    db.delete(project)
    db.commit()


def reorder(db: Session, ids: list[int]) -> Sequence[Project] | None:
    """
    Set the display order. `ids` must name every project exactly once, so a stale or partial
    list (e.g. from a second open tab) cannot silently scramble the order; returns None if not.
    """
    projects = {project.id: project for project in db.scalars(select(Project))}
    if len(ids) != len(set(ids)) or set(ids) != projects.keys():
        return None
    for position, project_id in enumerate(ids):
        projects[project_id].position = position
    db.commit()
    return list_all(db)
