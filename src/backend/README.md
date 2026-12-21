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

## Database

From `src/backend` with the venv active:

```bash
alembic upgrade head                             # apply migrations
python -m app.seed                               # sample data for local dev (refuses in production)
python -m app.seed --reset                       # wipe and re-seed
alembic revision --autogenerate -m "describe"    # after changing a model; review the file before committing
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
| `CONTACT_RATE_LIMIT` | `5` | Contact submissions allowed per client per window. |
| `CONTACT_RATE_WINDOW_SECONDS` | `3600` | Rate-limit window. The limiter is in-memory: per instance, reset on restart. |
| `CLIENT_IP_HEADER` | _(unset)_ | Header with the real client IP behind a trusted proxy (e.g. `x-real-ip`). Only set it if the proxy overwrites that header; otherwise clients can spoof it. |

## Layout

```
app/
├── main.py     # app factory, router registration
├── api/        # route handlers only: no business logic
├── core/       # config, database session
├── models/     # SQLAlchemy models
├── schemas/    # Pydantic request/response models (the API contract)
├── services/   # business logic and queries
└── seed.py     # dev-only sample data
migrations/     # Alembic migrations
```

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Liveness + database reachability |
| GET | `/api/experiences` | Published experiences, oldest first. Dates are `YYYY-MM`; `end: null` means ongoing. |
| GET | `/api/projects` | Published projects by `position`, then newest first. Dates are `YYYY-MM` or `null`. |
| POST | `/api/contact` | Store a contact message. `201` on success, `422` on invalid input, `429` (+ `Retry-After`) when rate limited. A filled `website` honeypot returns `201` but stores nothing. |

Project screenshots: put files in the repo's `public/projects/` and set `image_url` to `/projects/<file>` (alt text is required by the database).
