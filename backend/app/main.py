import logging

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import admin, auth, courses, evaluations, startups
from app.core.config import settings
from app.middleware.error_handlers import register_error_handlers
from app.middleware.logging import RequestLoggingMiddleware

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        description="API для предварительной оценки учебных стартапов с помощью ИИ-агентов",
        version="1.0.0",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
    )
    app.add_middleware(RequestLoggingMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)

    api = APIRouter(prefix="/api")

    @api.get("/health", tags=["Health"])
    def health():
        return {"status": "ok", "ai_provider": settings.ai_provider}

    for module in (auth, courses, startups, evaluations, admin):
        api.include_router(module.router)
    app.include_router(api)
    return app


app = create_app()
