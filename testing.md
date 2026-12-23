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

### Navbar
- Active section: the link of the section under the reading line gets `aria-current="location"` and the gliding pill; none in the hero; the last section is active once scrolled to the bottom.
- Hide on scroll: hidden after scrolling down past the top zone, shown again on scrolling up; small jitters are ignored; always shown near the top, while the mobile menu is open, when keyboard focus moves into it (mouse-click focus does not count), and never hidden with reduced motion.
- Mobile menu: a labelled button with `aria-expanded`/`aria-controls`; the panel lists every section; closes on Escape (focus back to the button), outside click, link choice, and focus leaving the navbar.
- Theme toggle keeps its accessible name ("Switch to … theme") and works with reduced motion (no animation).
- Theme switch reveal:
  - With View Transitions: the theme and React's re-render are both applied inside the update (before the snapshot); the new theme's snapshot is clipped by water-shaped keyframes starting at the toggle's centre; the temporary `theme-switching` class is removed afterwards.
  - Without View Transitions, or with reduced motion: switches instantly, no animation.
  - The icon morphs sun ↔ moon in step with the theme.
  - _Manual check in real browsers (Chrome, Safari, Firefox): smoothness of the wobbly edge; jsdom cannot render it._
- Water shape (pure): every keyframe has the same path structure (required for interpolation); starts as a point at the origin; the final frame's outline, curves included, lies beyond the farthest viewport corner for any origin and seed; mean radius never shrinks; irregular rather than circular; deterministic per seed.
- Scroll math (pure): active-section pick for any scroll position and section layout; visibility state machine (top zone, threshold, direction reversal).

### Footer
- Renders on every public route (not on `/lfs`); © current year and name; GitHub/LinkedIn open in a new tab and say so; resume link has `download`; "Back to top" targets the top of the page.

### Agentic build (cursors building each section)
- Content is always in the DOM: building only changes how blocks look (opacity/clip), never whether text exists. Screen readers, find-in-page and tests see everything from the first render.
- A section builds once per visit (per home-page mount): when it is engaged (visible enough) for a short dwell, cursors draw a wireframe over each block, then reveal it. Revisiting shows it finished; a remount of a built root (e.g. a retried request) does not rebuild it.
- Never in the way: any pointer press or keypress, focus moving into the section, or the section scrolling out of engagement finishes its build instantly (every block visible, cursors gone).
- Anchor jumps (navbar, hero buttons): sections passed on the way show up finished; only the target builds.
- API-backed sections: the wireframe covers the skeleton straight away; cursors wait while loading, then build the real content when it arrives. An error ends the build and shows the error state (with retry) normally.
- Experience: each flythrough card builds when it reaches the front, only after the section itself has finished. Projects: the cylinder faces build once, as part of the section.
- Reduced motion: no build, no cursors, no section fades: everything visible at once.
- Phones (coarse pointer): 2 cursors instead of 4.
- Cursors are decorative: `aria-hidden`, `pointer-events: none`.
- Build timeline (pure):
  - Every block is visited by exactly one cursor; blocks are revealed in the order they are visited; every block is fully revealed by the end of the work phase.
  - A cursor reaches a block before its wireframe appears there, and the wireframe appears before the reveal.
  - Total duration stays within the cap however many blocks there are; no blocks → nothing to animate.
  - Cursors leave and fade out after the work phase.
- Engagement (pure): tall sections (taller than the screen) engage on visible height, short ones on their visible share; hysteresis so a section on the threshold does not flicker between states.
- Measurement (pure): block positions are in the root's own (untransformed) coordinates, also when the root is scaled; a zero-size root (jsdom, `display: none`) does not produce NaN.

### Section transitions ("separate pages" feel)
- As a section leaves the screen it fades, shrinks slightly and (on fine pointers) blurs; the next one comes forward. Normal scrolling: no scroll hijacking, no snapping.
- Transition style (pure): fully clear while the section fills the reading area; monotonic fade on enter and exit; never fully transparent while it is the only thing on screen. Shrinks toward the edge still visible, so tall sections (the flythrough track) do not jump.
- Reduced motion: no transition styles at all.
- _Manual check in real browsers: the flythrough's sticky stage and the cylinder's 3D still work inside a fading section; scrolling stays smooth on a phone._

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
  - Magnetic is on every button-shaped control of the page (navbar resume and theme toggle, hero CTAs,
    cylinder arrows, project detail close/links, contact send/send-another, retry). Text links and tabs stay still.
  - A disabled magnet (the send button while it morphs into a progress bar) ignores the pointer and springs back.
- Education (between About and Experience; simple stacked cards):
  - Items render newest first, in one list; each card shows institution, program, dates, location, notes and courses.
  - An end month in the current month or later reads "Expected Mon YYYY"; a past end is a plain range; no end is "Present".
  - Empty courses / notes / location render nothing (no empty headings or lists).
  - Loading / error + retry / empty states as for Experience; cards are agentic-build blocks.
  - Date formatting (pure, fixed "now"): expected vs past vs ongoing, including the boundary month.
- API data parsing (`data/education.ts`): rejects missing fields, wrong types, malformed months.
- Experience (3D flythrough):
  - Items render oldest → newest; dates show as "Mon YYYY", a missing end date as "Present".
  - Loading shows skeletons; error shows a message and a working retry; empty list shows an empty state.
  - Reduced motion renders a flat timeline with every entry visible.
  - All entries live in one ordered list in DOM order, whatever the visual depth.
- API data parsing (`data/experiences.ts`): rejects missing fields, wrong types, and malformed month strings.
- Projects (cylinder carousel):
  - Projects render in API order inside one list; loading / error + retry / empty states as for Experience.
  - Cylinder with 3+ projects; grid with 1–2 projects or reduced motion.
  - Prev/next buttons and arrow keys rotate one step and wrap around; a live region announces the front project.
  - Only the front card is in the tab order; clicking a side card brings it to the front instead of opening it.
  - A drag does not count as a click.
  - Opening a card shows a dialog with bullets and links; Escape / close button closes it and returns focus to the card.
  - Cards without a screenshot show the generated visual; cards with one use its alt text.
- Carousel math (pure): face angles evenly spaced; radius large enough that faces never overlap; active index wraps for any rotation (negative, many turns); snapping lands on a face; bring-to-front takes the shortest way round.
- Project parsing: links that are not `http(s)` (e.g. `javascript:`) are dropped, never rendered.
- Skills (category tabs with gliding pill):
  - ARIA tabs pattern: one tablist, each tab controls one tabpanel; only the selected tab is in the tab order.
  - Arrow keys move selection and focus, wrapping; Home/End jump to first/last.
  - Clicking a tab shows its skills; every category and skill from the content file is reachable.
  - Pill moves without animation under reduced motion. _Manual check: jsdom does not run layout animations._
- Tab keyboard logic (pure): next/previous wrap, Home/End, unrelated keys ignored.
- Contact:
  - Fields have labels, `required`, and max lengths matching the API.
  - Submitting sends exactly name/email/message/website; the button morphs into a disabled progress bar (announced as "Sending message").
  - The liquid fill always runs its full duration, even when the server answers instantly; errors skip the wait and restore the button at once.
  - Reduced motion: no morph and no minimum wait; a plain disabled "Sending…" button instead.
  - Success replaces the form with a confirmation; the form can be reset to send another.
  - 422 maps server errors onto the matching fields; 429 says to try later; network errors say it couldn't send. Typed input survives every error.
  - The honeypot field is hidden from people and assistive tech and is not in the tab order.

### Admin (`/lfs`)
- Not linked anywhere in public navigation; renders outside the public layout; adds `noindex` while mounted.
- Admin code is a separate lazy chunk (public visitors never download it). _Manual check: `npm run build` emits a separate admin chunk._
- Session gate: an existing session goes straight to the dashboard; no session shows the login form; server unreachable shows an error with a working retry.
- Login: password field is labelled, `type=password`, `autocomplete=current-password`, required.
  - Wrong password → "wrong password" error, field cleared and refocused.
  - 429 → try-later message; 503 → login not configured; network error → couldn't reach server.
  - Success → dashboard.
- Sign out ends the session on the server and returns to the login form (even if the request fails, the UI does not stay "signed in").
- Dashboard: ARIA tabs (Messages, Projects, Experiences, Education) with arrow-key navigation; the Messages tab announces the unread count.
- Any admin request answering 401 returns to the login form with a "session expired" notice.
- Messages: newest first; unread ones are marked; opening an unread message marks it read on the server; "Mark unread" reverts it; reply is a `mailto:` link; delete needs hold-to-confirm and removes it.
- Projects, experiences and education (one field spec drives parsing, form and request body):
  - List shows drafts with a "Draft" badge; load failure shows an error with a working retry.
  - "New" opens an empty editor dialog; saving POSTs exactly the form's fields (bullets one per line, tech comma-separated, blank optional fields as `null`) and the list refreshes.
  - "Edit" opens the editor pre-filled; saving PUTs to that record.
  - Server 422 errors appear next to the matching field (or above the form for cross-field errors); nothing is lost from the form.
  - Escape / Cancel closes the editor without saving.
  - Delete needs hold-to-confirm.
- Project order: drag the handle (manual check: jsdom cannot drag), or arrow keys on the handle; the new order is saved with one request; a failed save restores the previous order and says so.
- Field spec (pure): item → form values → body round-trips; blank optional text → `null`; lines/tags split, trimmed, empties dropped; malformed API items are rejected.
- Order helper (pure): moving past either end is a no-op; moves return a new array.
- Hold-to-confirm: a click or a short press does nothing; holding the full duration (pointer, or Enter/Space) confirms exactly once; releasing early cancels; key auto-repeat does not restart the timer.

## Backend

### Edge cases and failure modes
- Empty, oversized, wrong-type, and unicode/emoji payloads.
- Strings with HTML/script, SQL fragments, and prompt-injection text are **stored and returned as inert data** (never interpreted, never executed).
- Unknown IDs → 404; malformed IDs → 422.
- Extra/unknown fields in requests are rejected.

### Auth (`/api/lfs/session`)
- Password checked against an argon2 hash from the env; the plain password is never stored.
  - Missing/blank/oversized/unknown-field bodies → 422; wrong password → 401 with a generic message.
  - A malformed hash in the env behaves like a wrong password (never a 500); no hash configured → 503.
  - A hash containing `$` survives being read from a `.env` file.
- Login sets cookie `lfs_session`: httpOnly, SameSite=Strict, Path=/api/lfs, Secure only in production, Max-Age = absolute lifetime.
- Only a SHA-256 of the token is stored; the raw token never appears in the database.
- `GET` with a valid session → 204; without, or with a forged token → 401.
- Expiry: idle longer than the idle timeout → 401 and the row is deleted; older than the absolute lifetime → 401 even if active; activity slides the idle window.
- Expired rows are purged on login.
- Logout (`DELETE`) deletes the session row and clears the cookie; the old token is then rejected. Works (204) even without a session.
- Login rate limit: per client IP (all attempts count, checked before hashing so it also bounds CPU) and a global cap; over either → 429 with `Retry-After`.
- Cross-site protection on unsafe methods: `Origin` must be a trusted origin when origins are configured (missing Origin rejected); production with no trusted origin configured fails closed. Bodies must be `application/json` (else 415).
- Every `/api/lfs` response carries `X-Robots-Tag: noindex` and `Cache-Control: no-store`.

### Public API
- `GET` projects / experiences return only published items, in the defined order.
- `GET /api/experiences`:
  - Empty table → `[]`.
  - Ordered by start month ascending; ties broken by end month (ongoing last), then id.
  - Dates serialized as `YYYY-MM`; ongoing roles have `end: null`.
  - Never exposes `published`, `created_at`, `updated_at`.
- Database: end date before start date is rejected by a DB constraint.

- `GET /api/projects`:
  - Empty table → `[]`; ordered by `position`, then newest start first (undated last), then id.
  - Only published; never exposes `published`, `position`, timestamps.
- Database: project end before start is rejected; an image without alt text is rejected.

- `GET /api/education`:
  - Empty table → `[]`; newest start first; on the same start, ongoing first, then later end; then id.
  - Only published; never exposes `published` or timestamps; dates as `YYYY-MM`, ongoing `end: null`.
- Database: education end before start is rejected.

### Migrations
- `alembic upgrade head` on an empty database produces exactly the schema the models declare (no drift).

### Dev seed
- Seeds sample experiences and projects into an empty database; refuses if either table has rows unless reset is requested.
- Refuses to run when `ENVIRONMENT=production`.
- `POST` contact: valid message is stored; honeypot-filled submissions are dropped silently; rate limited per client.

### Contact API (`POST /api/contact`)
- Valid message → 201 `{"status": "received"}` and one stored row (name/email trimmed).
- Honeypot filled → identical 201 response, nothing stored.
- 422 for: missing fields, blank/whitespace-only, over max length, message under min length, malformed email, unknown fields, NUL characters (Postgres rejects them; must never become a 500).
- Markup and SQL-looking text are stored verbatim as inert data.
- Rate limit: the (limit+1)th attempt from one client within the window → 429 with `Retry-After`; invalid and honeypot attempts count too; other clients are unaffected; the window expires.
- Never exposes stored messages (no GET on this route).

### Rate limiter (pure, fake clock)
- Allows up to `limit` hits per key per window; reports seconds until the next allowed hit; forgets expired hits; keys are independent.

### Admin API (`/api/lfs/*`)
- Every route returns 401 without a valid session (checked for every method and path).
- Experiences, projects and education:
  - `GET` lists drafts too, in the public display order, with `published`, timestamps (and `position` for projects).
  - `POST` → 201 with the stored record; `PUT /{id}` replaces it entirely; `DELETE /{id}` → 204. Unknown id → 404 (and nothing changes); non-numeric or out-of-range id → 422 (never a 500).
  - Validation (422, nothing stored): unknown fields, missing required fields, blank/whitespace-only or oversized text, NUL characters, too many bullets/tech/notes/courses items, months not `YYYY-MM` (e.g. `2024-13`, `2024-01-15`, `202401`), end before start, links that are not absolute `http(s)` (`javascript:`, `ftp:`, relative), image paths that are protocol-relative (`//evil.example`), an image without alt text.
  - Text is trimmed; empty optional text becomes `null`.
  - Unpublishing removes the item from the public endpoint; publishing adds it.
  - Markup and SQL-looking text are stored and returned verbatim.
- Project order: `PUT /projects/order` with every project id exactly once sets the order (public endpoint follows it); missing, duplicate or unknown ids → 422 and the order is unchanged. New projects go last.
- Messages: `GET` newest first with all fields; `PATCH /{id}` with `{"read": bool}` only; `DELETE /{id}` → 204; unknown id → 404.

## Deployment

Production layout: site on `example.com` (Vercel), API on `api.example.com` (Railway), called directly with CORS. Both share a site, so the SameSite=Strict admin cookie is sent; Railway's edge overwrites `X-Real-IP`, so per-IP limits see real visitors.

- `DATABASE_URL` in Railway's `postgres://` / `postgresql://` form is accepted (normalized to the psycopg driver); other URLs are untouched.
- Production-like settings (HTTPS, `SITE_ORIGIN`, `CORS_ORIGINS`, `CLIENT_IP_HEADER=x-real-ip`):
  - CORS preflight from the site origin allows credentials and the admin methods; other origins get no CORS headers.
  - Full admin flow from the site origin: login → Secure cookie → session check → admin list → logout.
  - Per-IP rate limits key on `X-Real-IP`: different visitors are limited independently.
- Favicon (manual): the tab and iOS home-screen icon show the cropped portrait drawing, not the blank globe; `/favicon.png` and `/apple-touch-icon.png` are served as static files, not the SPA fallback.
- `vercel.json`: unknown paths (e.g. `/lfs`, typos) fall back to `index.html`; hashed assets are cached immutably; security headers on every response; `/lfs` gets `X-Robots-Tag: noindex`; no rewrite proxies `/api` (the API is called directly).
- _Manual after first deploy: log in to `/lfs` on the real domain; check the API sees distinct visitor IPs (two networks); confirm the migration ran in Railway's pre-deploy logs._

## Regression log

| Date | Bug | Test |
|------|-----|------|
| 2026-12-21 | Dev server: frontend modules in `src/frontend/api/` were served at `/api/*.ts`, which the Vite proxy forwarded to FastAPI (404), so the app failed to load in dev once a section imported them. Production builds and tests were unaffected. Fixed by renaming the folder to `src/frontend/data/`. | `tests/frontend/app/devServer.test.ts`: no served file may have a URL under the proxied `/api` prefix. |
| 2026-12-22 | Navbar stayed pinned (never hid on scroll) after clicking the theme toggle or a navbar link with the mouse, until the page was reloaded or something else was clicked. Mouse clicks focus buttons/links in Chrome and Firefox, and the "keep shown while focus is inside" rule counted that focus. Fixed by counting keyboard focus only: focus that follows a pointer press inside the navbar is ignored. | `tests/frontend/components/navbar.test.tsx`: "still hides after … is clicked with the mouse" (theme toggle and section link). |
| 2026-12-22 | Agentic build (caught in a real browser before merge): cursors spawning just outside the content edge made the page wider than the screen while a section was building, so phones zoomed out (390 px viewport laid out at 466 px). Fixed by clipping the cursor overlay sideways just inside the page padding. | _Manual check: jsdom has no layout._ Measured in headless Chrome at 390 px: `scrollWidth` stays 390 during a build. |
| 2026-12-22 | Agentic build (caught before merge): the last experience card stayed "at the front" after the flythrough stage scrolled off, so it built off screen when the visitor scrolled past to Projects. Fixed by building cards only while the stage fills the screen. | `tests/frontend/sections/experience/pose.test.ts`: `stageOnScreen` is false while the stage rises into view and after it has left. |
