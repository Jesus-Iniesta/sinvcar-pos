"""Punto de entrada de la API FastAPI de Sinvcar (rutas bajo /api/v2)."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core import health
from app.core.config import Settings, get_settings
from app.core.db import create_engine, create_sessionmaker
from app.core.errors import registrar_manejadores
from app.core.redis import create_redis
from app.core.security import JWTService
from app.modules.usuarios.adapters.api.routes import auth_router, usuarios_router

API_PREFIX = "/api/v2"


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()  # falla al arrancar si falta configuración

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        engine = create_engine(settings)
        redis = create_redis(settings)
        app.state.settings = settings
        app.state.jwt = JWTService.from_settings(settings)
        app.state.engine = engine
        app.state.sessionmaker = create_sessionmaker(engine)
        app.state.redis = redis
        app.state.node_role = None
        try:
            yield
        finally:
            await redis.aclose()
            await engine.dispose()

    app = FastAPI(
        title="Sinvcar API",
        version="0.1.0",
        openapi_url=f"{API_PREFIX}/openapi.json",
        docs_url=f"{API_PREFIX}/docs",
        redoc_url=None,
        lifespan=lifespan,
    )
    registrar_manejadores(app)
    app.include_router(health.router, prefix=API_PREFIX)
    app.include_router(auth_router, prefix=API_PREFIX)
    app.include_router(usuarios_router, prefix=API_PREFIX)
    return app


app = create_app()
