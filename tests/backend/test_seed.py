import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.models import Experience, Project
from app.seed import SAMPLE_EXPERIENCES, SAMPLE_PROJECTS, SeedError, seed


def count(db: Session, model: type = Experience) -> int:
    return db.scalar(select(func.count()).select_from(model)) or 0


def test_seeds_an_empty_database(db_session: Session, settings: Settings) -> None:
    assert seed(db_session, settings) == len(SAMPLE_EXPERIENCES) + len(SAMPLE_PROJECTS)
    assert count(db_session, Experience) == len(SAMPLE_EXPERIENCES)
    assert count(db_session, Project) == len(SAMPLE_PROJECTS)


@pytest.mark.parametrize("samples", [SAMPLE_EXPERIENCES, SAMPLE_PROJECTS])
def test_seed_includes_an_unpublished_entry_to_exercise_filtering(samples) -> None:
    assert any(values.get("published") is False for values in samples)


def test_refuses_when_only_one_table_has_rows(db_session: Session, settings: Settings) -> None:
    db_session.add(Project(title="mine", summary="s", bullets=[], tech=[]))
    db_session.commit()
    with pytest.raises(SeedError, match="projects"):
        seed(db_session, settings)
    assert count(db_session, Experience) == 0


def test_refuses_non_empty_database_without_reset(db_session: Session, settings: Settings) -> None:
    seed(db_session, settings)
    with pytest.raises(SeedError, match="--reset"):
        seed(db_session, settings)
    assert count(db_session) == len(SAMPLE_EXPERIENCES)


def test_reset_replaces_existing_rows(db_session: Session, settings: Settings) -> None:
    seed(db_session, settings)
    seed(db_session, settings, reset=True)
    assert count(db_session, Experience) == len(SAMPLE_EXPERIENCES)
    assert count(db_session, Project) == len(SAMPLE_PROJECTS)


def test_refuses_to_run_in_production(db_session: Session) -> None:
    prod = Settings(environment="production", database_url="sqlite://")
    with pytest.raises(SeedError, match="production"):
        seed(db_session, prod)
    assert count(db_session) == 0
