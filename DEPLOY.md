# Deploying

Production layout:

| Part | Host | Address |
|------|------|---------|
| Frontend (static Vite build) | Vercel | `https://example.com` |
| API (FastAPI) + Postgres | Railway | `https://api.example.com` |

The browser calls the API domain directly (CORS). Keep both on **the same registrable domain**: the admin cookie is `SameSite=Strict`, and Railway only sees real visitor IPs (for rate limiting) when nothing proxies in front of it. Replace `example.com` below with your domain.

## 1. Railway: database and API

1. **New project → Deploy from GitHub repo** → this repository.
2. **+ New → Database → PostgreSQL** in the same project.
3. On the API service, **Settings**:

   | Setting | Value |
   |---------|-------|
   | Root Directory | `/src/backend` |
   | Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
   | Pre-deploy Command | `alembic upgrade head` (migrations run before each release; a failure stops the deploy) |
   | Healthcheck Path | `/api/health` |
   | Replicas | `1` (rate limits are in memory, per instance) |
   | Watch Paths | `/src/backend/**` (frontend-only commits don't redeploy the API) |

   Python 3.13 comes from `src/backend/.python-version`; dependencies from `requirements.txt`.
4. **Variables** (API service):

   | Variable | Value |
   |----------|-------|
   | `ENVIRONMENT` | `production` |
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (reference; the `postgres://` form is fine) |
   | `ADMIN_PASSWORD_HASH` | output of `python -m app.hash_password`, pasted **without** quotes |
   | `SITE_ORIGIN` | `https://example.com` |
   | `CORS_ORIGINS` | `https://example.com,https://www.example.com` |
   | `CLIENT_IP_HEADER` | `x-real-ip` (Railway's edge overwrites it, so it can't be spoofed) |

   Everything else has sensible defaults (see [src/backend/README.md](src/backend/README.md#configuration)).
5. **Networking → Custom Domain** → `api.example.com`, then add the DNS record Railway shows at your registrar.
6. Check: `https://api.example.com/api/health` → `{"status":"ok","database":"ok"}`. API docs are off in production (`/api/docs` is 404, as intended).

## 2. Vercel: frontend

1. **Add New → Project** → import this repository. Leave Root Directory as the repo root; build settings come from `vercel.json`.
2. **Environment Variables** (Production): `VITE_API_URL` = `https://api.example.com/api`. It is baked in at build time: redeploy after changing it.
3. **Domains**: add `example.com` and `www.example.com`, with `www` redirecting to the apex.
4. **Analytics**: enable Web Analytics (the `<Analytics />` component is already in the app).

Preview deployments (`*.vercel.app`) are not in `CORS_ORIGINS`, so their API-backed sections show the "unavailable" state. That's expected.

## 3. After the first deploy

- [ ] Home page shows projects and experiences (empty until you add some in the admin).
- [ ] `https://example.com/lfs` loads directly (also after a reload) and signing in works.
- [ ] Add a project and an experience in the admin; they appear on the home page.
- [ ] Send a test message through the contact form; it shows up in the admin inbox.
- [ ] Railway → API service → Deployments: the pre-deploy log shows `alembic upgrade head` ran.

The dev seed (`python -m app.seed`) refuses to run in production: real content goes in through `/lfs`.

## Operations

- **New migration**: commit it; the next Railway deploy applies it before starting the new release.
- **Change the admin password**: generate a new hash, update `ADMIN_PASSWORD_HASH`, redeploy. Existing sessions end on their own within 2 hours; to end them now, delete the rows in `admin_sessions`.
- **Rate limits** reset on every deploy and are per instance. Scaling beyond one replica needs a shared store first.
