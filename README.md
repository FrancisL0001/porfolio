# Portfolio

Personal website of Francois Leutou: React + TypeScript + Tailwind frontend, FastAPI + Postgres backend, with a hidden admin panel for managing content.

Each section is "built" by agent cursors as you scroll to it, and fades like a page turn as you leave. Any click or keypress skips the build, and with reduced motion everything shows at once.

## Quick start

Requires Node 22+, Python 3.13+, Docker.

```bash
npm install                  # frontend dependencies
npm run dev                  # http://localhost:5173
```

The backend has its own setup: see [src/backend/README.md](src/backend/README.md). The frontend runs without it; API-backed sections show their empty/error state.

The admin panel lives at `/lfs` (not linked anywhere). It needs the backend and an admin password hash: see [Admin password](src/backend/README.md#admin-password).

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Frontend dev server (proxies `/api` to `localhost:8000`) |
| `npm run build` | Type-check and build to `dist/` |
| `npm test` | Frontend tests (Vitest) |
| `src/backend/.venv/bin/pytest` | Backend tests (pytest) |

## Layout

```
src/frontend/   React app (Vite root)
src/backend/    FastAPI app
tests/          frontend/ and backend/ tests, mirroring src/
public/         static files served as-is (resume.pdf)
```

## Docs

- [PROJECT_DESCRIPTION.md](PROJECT_DESCRIPTION.md): goals, features, design decisions
- [testing.md](testing.md): test plan and regression log
- [DEPLOY.md](DEPLOY.md): production setup (Vercel + Railway) and operations
