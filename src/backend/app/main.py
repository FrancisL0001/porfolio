from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import contact, education, experiences, health, lfs, projects
from app.core.config import Settings, get_settings
from app.core.rate_limit import RateLimiter


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    app = FastAPI(
        title="Portfolio API",
        # Interactive docs are a development convenience only.
        docs_url=None if settings.is_production else "/api/docs",
        redoc_url=None,
        openapi_url=None if settings.is_production else "/api/openapi.json",
    )

    if settings.cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origins,
            allow_credentials=True,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
            expose_headers=["Retry-After"],
            allow_headers=["Content-Type"],
        )

    app.state.settings = settings
    app.state.contact_limiter = RateLimiter(settings.contact_rate_limit, settings.contact_rate_window_seconds)
    app.state.login_limiter = RateLimiter(settings.admin_login_rate_limit, settings.admin_login_rate_window_seconds)
    app.state.login_global_limiter = RateLimiter(
        settings.admin_login_global_limit, settings.admin_login_global_window_seconds
    )
    app.middleware("http")(lfs.admin_headers)

    app.include_router(health.router, prefix="/api")
    app.include_router(experiences.router, prefix="/api")
    app.include_router(projects.router, prefix="/api")
    app.include_router(education.router, prefix="/api")
    app.include_router(contact.router, prefix="/api")
    app.include_router(lfs.router, prefix="/api")
    return app


app = create_app()
