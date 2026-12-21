from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import experiences, health, projects
from app.core.config import Settings, get_settings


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
            allow_headers=["Content-Type"],
        )

    app.include_router(health.router, prefix="/api")
    app.include_router(experiences.router, prefix="/api")
    app.include_router(projects.router, prefix="/api")
    return app


app = create_app()
