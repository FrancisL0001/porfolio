"""Admin API. Every route lives under /api/lfs; all but login require a session."""

from collections.abc import Awaitable, Callable

from fastapi import APIRouter, Depends, Request, Response

from app.api.lfs import education, experiences, messages, projects, session
from app.api.lfs.deps import COOKIE_PATH, guard_writes, require_admin

router = APIRouter(prefix="/lfs", tags=["admin"], dependencies=[Depends(guard_writes)])
router.include_router(session.router)  # login must stay reachable without a session
for content in (experiences, projects, education, messages):
    router.include_router(content.router, dependencies=[Depends(require_admin)])


async def admin_headers(request: Request, call_next: Callable[[Request], Awaitable[Response]]) -> Response:
    """Keep admin responses out of search indexes and every cache, errors included."""
    response = await call_next(request)
    path = request.url.path
    if path == COOKIE_PATH or path.startswith(f"{COOKIE_PATH}/"):
        response.headers["X-Robots-Tag"] = "noindex"
        response.headers["Cache-Control"] = "no-store"
    return response
