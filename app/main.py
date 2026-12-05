"""Фабрика FastAPI-приложения: подключает API и раздаёт модульный фронтенд."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.config import FRONTEND_DIR, settings
from app.routes import router as api_router


def create_app() -> FastAPI:
    application = FastAPI(
        title=settings.app_title,
        version=settings.app_version,
        description="Локальный сервер и API брендированного 3D-лендинга газировки «РАЗРЯД».",
    )

    application.include_router(api_router)

    @application.get("/", include_in_schema=False)
    def serve_index() -> FileResponse:
        return FileResponse(
            FRONTEND_DIR / "index.html",
            headers={"Cache-Control": "no-cache"},
        )

    application.mount(
        "/",
        StaticFiles(directory=str(FRONTEND_DIR), html=True),
        name="frontend",
    )
    return application


app = create_app()
