# Backend (FastAPI)

Serves the portfolio's content API and the `/lfs` admin API under `/api`.

## Setup

Requires Python 3.13+ and Docker (for the local database).

```bash
cd src/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt   # or requirements.txt for production deps only
cp .env.example .env                  # then edit values if needed
```

Start Postgres (from the repo root):

```bash
docker compose up -d db
```

## Run

```bash
cd src/backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```

- Health check: http://localhost:8000/api/health
- Interactive docs (non-production only): http://localhost:8000/api/docs

The Vite dev server proxies `/api` to port 8000, so the frontend needs no extra config.

## Test

From the repo root (tests live in `tests/backend/` and use in-memory SQLite, so no database needs to be running):

```bash
src/backend/.venv/bin/pytest
```

## Configuration

| Variable | Default | Purpose |
|----------|---------|---------|
| `ENVIRONMENT` | `development` | `development`, `test` or `production`. Production disables API docs. |
| `DATABASE_URL` | local Docker Postgres | SQLAlchemy URL, e.g. `postgresql+psycopg://user:pass@host:5432/db` |
| `CORS_ORIGINS` | _(empty)_ | Comma-separated origins. Leave empty when the frontend proxies `/api` (dev and prod). |

## Layout

```
app/
├── main.py     # app factory, router registration
├── api/        # route handlers only: no business logic
├── core/       # config, database session
└── models/     # SQLAlchemy models
```

`services/` (business logic) and `schemas/` (Pydantic request/response models) are added with the first feature that needs them.
