"""Punto de entrada de la API FastAPI de Sinvcar (rutas bajo /api/v2)."""

from fastapi import FastAPI

from app.core.config import get_settings


def create_app() -> FastAPI:
    get_settings()  # falla al arrancar si falta configuración obligatoria
    return FastAPI(
        title="Sinvcar API",
        version="0.1.0",
        openapi_url="/api/v2/openapi.json",
        docs_url="/api/v2/docs",
        redoc_url=None,
    )


app = create_app()
