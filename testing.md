# Testing Plan

Living document: test strategy, invariants per area, and a regression log.
Stacks: **Vitest + Testing Library** (frontend), **pytest + FastAPI TestClient** (backend).

## Principles

- Test behavior a visitor or the admin can observe, not implementation details.
- Mock only at true boundaries (network in frontend tests, clock where needed). No mocking of our own modules.
- Frontend tests never touch the network: `fetch` fails by default (the API-down path); tests that need data stub it explicitly.
- Every bug gets an entry in the regression log below **and** a test that reproduces it.
- Animations are progressive enhancement: content must be present and usable with motion disabled.

## Global invariants (must never break)

1. All public content (name, sections, projects, experiences, contact form) renders and is readable with `prefers-reduced-motion: reduce`.
2. The site is fully keyboard-navigable; every interactive element has a visible focus state and an accessible name.
3. The public site renders a usable page when the API is down or slow (skeleton → graceful empty/error state, never a blank page or crash).
4. `/lfs` and every admin API route reject unauthenticated requests. No admin data ever reaches the public endpoints.
5. Contact form input is validated server-side; client validation is a convenience only.
6. Default theme is dark; the user's theme choice persists across reloads.

## Frontend

### Foundation
- App mounts without errors; navbar renders on every route.
- Resume download link points to the PDF and has the `download` attribute.
- Theme: defaults to dark, toggle switches it, choice persists (localStorage), no flash of wrong theme.
- Unknown routes show a not-found view (not a crash).

### Data layer (`src/frontend/data/`)
- Parses valid responses into typed objects.
- Network error / non-2xx / malformed JSON → typed error, never an unhandled rejection.

### Sections (filled in as each section is built)
- Hero:
  - Name is the page's only `h1`; summary and tags render as text (not images).
  - "See my work" links to `#projects`, "Get in touch" to `#contact`.
  - GitHub and LinkedIn links open in a new tab with `rel="noopener"` and announce that to screen readers.
  - All content is present immediately with reduced motion (no hidden-until-animated text).
- About:
  - Heading, bio paragraphs, and hobbies render from the content file.
  - Portrait has descriptive alt text and fixed dimensions (no layout shift).
- Effects (pure math tested directly, components tested for opt-out):
  - Magnetic: no offset at element center; offset scales with distance and never exceeds `strength × half-size`.
  - Velocity tilt: zero velocity gives zero tilt; tilt follows velocity sign; clamped to the max angle.
  - Both effects apply no transform with `prefers-reduced-motion: reduce` or on coarse (touch) pointers.
- Experience (3D flythrough):
  - Items render oldest → newest; dates show as "Mon YYYY", a missing end date as "Present".
  - Loading shows skeletons; error shows a message and a working retry; empty list shows an empty state.
  - Reduced motion renders a flat timeline with every entry visible.
  - All entries live in one ordered list in DOM order, whatever the visual depth.
- API data parsing (`data/experiences.ts`): rejects missing fields, wrong types, and malformed month strings.
- Projects (cylinder carousel): keyboard arrows rotate; each card reachable via Tab; works with 0, 1, and many projects.
- Skills: _TBD_
- Contact: required fields, length limits, success/error states, button disabled while submitting.

### Admin (`/lfs`)
- Not linked anywhere in public navigation.
- Login failure shows an error; success shows the dashboard.
- CRUD for projects and experiences; messages list and delete.
- Destructive actions require hold-to-confirm.

## Backend

### Edge cases and failure modes
- Empty, oversized, wrong-type, and unicode/emoji payloads.
- Strings with HTML/script, SQL fragments, and prompt-injection text are **stored and returned as inert data** (never interpreted, never executed).
- Unknown IDs → 404; malformed IDs → 422.
- Extra/unknown fields in requests are rejected.

### Auth
- Wrong password → 401, with a generic message (no hint which part failed).
- Login sets an httpOnly, SameSite, Secure (in prod) session cookie.
- Expired/invalid/forged session → 401.
- Logout invalidates the session server-side.
- Repeated failed logins are rate limited.

### Public API
- `GET` projects / experiences return only published items, in the defined order.
- `GET /api/experiences`:
  - Empty table → `[]`.
  - Ordered by start month ascending; ties broken by end month (ongoing last), then id.
  - Dates serialized as `YYYY-MM`; ongoing roles have `end: null`.
  - Never exposes `published`, `created_at`, `updated_at`.
- Database: end date before start date is rejected by a DB constraint.

### Migrations
- `alembic upgrade head` on an empty database produces exactly the schema the models declare (no drift).

### Dev seed
- Seeds sample data into an empty database; refuses a non-empty one unless reset is requested.
- Refuses to run when `ENVIRONMENT=production`.
- `POST` contact: valid message is stored; honeypot-filled submissions are dropped silently; rate limited per client.

### Admin API
- Create / update / delete for projects and experiences, list / delete for messages.
- Every route returns 401 without a valid session.

## Regression log

| Date | Bug | Test |
|------|-----|------|
| 2026-12-21 | Dev server: frontend modules in `src/frontend/api/` were served at `/api/*.ts`, which the Vite proxy forwarded to FastAPI (404), so the app failed to load in dev once a section imported them. Production builds and tests were unaffected. Fixed by renaming the folder to `src/frontend/data/`. | `tests/frontend/app/devServer.test.ts`: no served file may have a URL under the proxied `/api` prefix. |
