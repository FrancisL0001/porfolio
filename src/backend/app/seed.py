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
from app.models import Experience, Project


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


# Real projects from the resume (links left empty rather than guessed), plus samples.
SAMPLE_PROJECTS: list[dict[str, Any]] = [
    dict(
        title="Trackable",
        summary="One timeline for assignments, deadlines and events from Canvas, Google Calendar, Gradescope and ICS feeds.",
        bullets=[
            "FastAPI/SQLAlchemy backend with JWT auth, encrypted credential storage, rate limiting and SSRF protection.",
            "Vite + React + TypeScript frontend using TanStack Query.",
            "Pluggable integration layer with a demo-data mode; 75+ automated tests (Pytest + Vitest).",
        ],
        tech=["React", "TypeScript", "FastAPI", "SQLAlchemy"],
        start_date=date(2026, 5, 1),
        end_date=date(2026, 7, 1),
        position=0,
    ),
    dict(
        title="Document Search & Tagging",
        summary="Hybrid semantic + TF-IDF search over 75+ policy and research documents, with sub-200ms latency.",
        bullets=[
            "sentence-transformers embeddings combined with TF-IDF scoring, indexed with FAISS.",
            "Unsupervised k-means clustering auto-generates topic tags across 8 domain clusters.",
            "Pre-computed artifacts offloaded to Cloudflare R2 and fetched at startup.",
        ],
        tech=["Python", "FastAPI", "React", "FAISS"],
        start_date=date(2026, 5, 1),
        end_date=date(2026, 5, 1),
        position=1,
    ),
    dict(
        title="Sample CLI Tool",
        summary="Placeholder project for local development. Exercises links and an undated entry.",
        bullets=["Placeholder entry."],
        tech=["Rust"],
        repo_url="https://example.com/sample-cli",
        demo_url="https://example.com/sample-cli/demo",
        position=2,
    ),
    dict(
        title="Sample Game",
        summary="Placeholder project for local development. Exercises a long title and many tech tags.",
        bullets=["Placeholder entry.", "Second bullet."],
        tech=["TypeScript", "Canvas", "WebAudio", "Vite", "Vitest"],
        start_date=date(2025, 11, 1),
        end_date=date(2026, 1, 1),
        position=3,
    ),
    dict(
        title="Sample Project",
        summary="Placeholder project for local development. Exercises a long title and many tech tags.",
        bullets=["Placeholder entry.", "Second bullet."],
        tech=["TypeScript", "Canvas", "WebAudio", "Vite", "Vitest"],
        start_date=date(2025, 11, 30),
        end_date=date(2026, 1, 1),
        position=4,
    ),
    dict(
        title="Hidden Draft Project",
        summary="Must never appear on the public site.",
        bullets=[],
        tech=[],
        position=0,
        published=False,
    ),
]

SEEDED_MODELS: list[tuple[type, list[dict[str, Any]]]] = [
    (Experience, SAMPLE_EXPERIENCES),
    (Project, SAMPLE_PROJECTS),
]


def seed(db: Session, settings: Settings, *, reset: bool = False) -> int:
    """Insert sample data into every seeded table. Returns the number of rows inserted."""
    if settings.is_production:
        raise SeedError("Refusing to seed a production database.")

    for model, _ in SEEDED_MODELS:
        existing = db.scalar(select(func.count()).select_from(model)) or 0
        if existing and not reset:
            raise SeedError(f"{model.__tablename__} already has {existing} rows; pass --reset to replace them.")

    inserted = 0
    for model, samples in SEEDED_MODELS:
        if reset:
            db.execute(delete(model))
        db.add_all(model(**values) for values in samples)
        inserted += len(samples)
    db.commit()
    return inserted


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reset", action="store_true", help="delete existing rows first")
    args = parser.parse_args()
    with get_sessionmaker()() as db:
        try:
            count = seed(db, get_settings(), reset=args.reset)
        except SeedError as err:
            raise SystemExit(f"seed: {err}") from err
    print(f"seed: inserted {count} rows")


if __name__ == "__main__":
    main()
