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

## Admin password

The `/lfs` admin signs in with one password, stored only as an argon2 hash:

```bash
python -m app.hash_password      # prompts twice, prints the hash
```

Put the output in `.env` as `ADMIN_PASSWORD_HASH='<hash>'` (single quotes: the hash contains `$`). In Railway, paste it as the variable's value. Without a hash, admin login returns `503`.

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
| `DATABASE_URL` | local Docker Postgres | Postgres URL. `postgres://` and `postgresql://` (as Railway provides them) are switched to the installed psycopg 3 driver automatically. |
| `CORS_ORIGINS` | _(empty)_ | Comma-separated origins allowed to call the API from a browser. Empty in dev (Vite proxies `/api`); in production, the site's origin(s): see [DEPLOY.md](../../DEPLOY.md). |
| `CONTACT_RATE_LIMIT` | `5` | Contact submissions allowed per client per window. |
| `CONTACT_RATE_WINDOW_SECONDS` | `3600` | Rate-limit window. The limiter is in-memory: per instance, reset on restart. |
| `CLIENT_IP_HEADER` | _(unset)_ | Header with the real client IP behind a trusted proxy (e.g. `x-real-ip`). Only set it if the proxy overwrites that header; otherwise clients can spoof it. |
| `ADMIN_PASSWORD_HASH` | _(unset)_ | argon2 hash of the admin password (see above). Unset disables admin login. |
| `ADMIN_SESSION_IDLE_MINUTES` | `60` | Signed out after this long without admin activity. |
| `ADMIN_SESSION_MAX_MINUTES` | `120` | Signed out this long after login, active or not. |
| `ADMIN_LOGIN_RATE_LIMIT` / `_WINDOW_SECONDS` | `5` / `900` | Login attempts per client IP per window. |
| `ADMIN_LOGIN_GLOBAL_LIMIT` / `_WINDOW_SECONDS` | `30` / `3600` | Login attempts from everyone combined per window. |
| `SITE_ORIGIN` | _(unset)_ | Public site origin, e.g. `https://example.com`. Admin writes must come from it (or `CORS_ORIGINS`). **Required in production**, where admin writes are refused without it. |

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
| GET | `/api/education` | Published education, newest first. Dates are `YYYY-MM`; `end: null` means ongoing (a future `end` shows as expected). |
| GET | `/api/projects` | Published projects by `position`, then newest first. Dates are `YYYY-MM` or `null`. |
| POST · GET · DELETE | `/api/lfs/session` | Admin login (`{"password"}` → `204` + cookie; `401`, `429`, `503`) · session check (`204`/`401`) · logout (`204`). |
| GET · POST | `/api/lfs/experiences` | Admin: all experiences (drafts too, with `published` and timestamps) · create (`201`). |
| PUT · DELETE | `/api/lfs/experiences/{id}` | Admin: replace the whole record · delete (`204`). `404` if unknown. |
| GET · POST | `/api/lfs/projects` | Admin: all projects in display order (with `position`) · create (`201`, added last). |
| PUT | `/api/lfs/projects/order` | Admin: `{"ids": [...]}` listing every project exactly once sets the order; otherwise `422`. |
| PUT · DELETE | `/api/lfs/projects/{id}` | Admin: replace the whole record (position kept) · delete (`204`). |
| GET · POST | `/api/lfs/education` | Admin: all education items (drafts too, with `published` and timestamps) · create (`201`). |
| PUT · DELETE | `/api/lfs/education/{id}` | Admin: replace the whole record · delete (`204`). `404` if unknown. |
| GET | `/api/lfs/messages` | Admin: contact messages, newest first. |
| PATCH · DELETE | `/api/lfs/messages/{id}` | Admin: `{"read": bool}` · delete (`204`). |
| POST | `/api/contact` | Store a contact message. `201` on success, `422` on invalid input, `429` (+ `Retry-After`) when rate limited. A filled `website` honeypot returns `201` but stores nothing. |

Admin routes (`/api/lfs/*`) use an httpOnly `lfs_session` cookie (SameSite=Strict, path `/api/lfs`), so the frontend must reach the API on the same site: the Vite proxy in dev, `api.<your-domain>` in production (see [DEPLOY.md](../../DEPLOY.md)). Unsafe methods require a trusted `Origin` and JSON bodies. Admin bodies are validated strictly: unknown fields rejected, text trimmed (blank optional text becomes `null`), months as `YYYY-MM`, links absolute `http(s)`, images a `/path` or `http(s)` URL with alt text. Responses carry `X-Robots-Tag: noindex` and `Cache-Control: no-store`.

Project screenshots: put files in the repo's `public/projects/` and set `image_url` to `/projects/<file>` (alt text is required by the database).
