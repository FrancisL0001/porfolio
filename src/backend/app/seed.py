"""Development seed data. Run from src/backend:  python -m app.seed [--reset]

Sample content only, so local development has something to render.
Real content is entered through the admin panel.
"""

import argparse
from datetime import date
from typing import Any

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.db import get_sessionmaker
from app.models import Experience


class SeedError(RuntimeError):
    pass


SAMPLE_EXPERIENCES: list[dict[str, Any]] = [
    dict(
        organization="Example Corp",
        role="Software Engineering Intern (sample)",
        location="Remote",
        start_date=date(2025, 6, 1),
        end_date=date(2025, 8, 1),
        bullets=["Placeholder entry for local development.", "Exercises a role that has ended."],
        tech=["Python", "PostgreSQL"],
    ),
    dict(
        organization="Sample Research Lab",
        role="Research Assistant (sample)",
        location="Providence, RI",
        start_date=date(2026, 1, 1),
        end_date=date(2026, 5, 1),
        bullets=["Placeholder entry for local development."],
        tech=["PyTorch"],
    ),
    dict(
        organization="Brown University Department of Computer Science",
        role="Undergraduate Teaching Assistant",
        location="Providence, RI",
        start_date=date(2026, 12, 1),
        end_date=None,
        bullets=[
            "Assisted in teaching computer science courses, providing support to students, "
            "grading assignments, and helping to develop course materials.",
            "Gained experience in educational technology and pedagogy.",
        ],
        tech=["Python"],
    ),
    dict(
        organization="Hidden Draft Inc.",
        role="Unpublished entry (sample)",
        location=None,
        start_date=date(2026, 2, 1),
        end_date=None,
        bullets=["Must never appear on the public site."],
        tech=[],
        published=False,
    ),
]


def seed(db: Session, settings: Settings, *, reset: bool = False) -> int:
    """Insert sample data. Returns the number of rows inserted."""
    if settings.is_production:
        raise SeedError("Refusing to seed a production database.")

    existing = db.scalar(select(func.count()).select_from(Experience)) or 0
    if existing and not reset:
        raise SeedError(f"experiences already has {existing} rows; pass --reset to replace them.")
    if reset:
        db.execute(delete(Experience))

    rows = [Experience(**values) for values in SAMPLE_EXPERIENCES]
    db.add_all(rows)
    db.commit()
    return len(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reset", action="store_true", help="delete existing rows first")
    args = parser.parse_args()
    with get_sessionmaker()() as db:
        try:
            count = seed(db, get_settings(), reset=args.reset)
        except SeedError as err:
            raise SystemExit(f"seed: {err}") from err
    print(f"seed: inserted {count} experiences")


if __name__ == "__main__":
    main()
