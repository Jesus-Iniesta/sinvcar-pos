"""Punto de entrada de la API FastAPI de Sinvcar (rutas bajo /api/v2)."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core import health
from app.core.config import Settings, get_settings
from app.core.db import create_engine, create_sessionmaker
from app.core.errors import registrar_manejadores
from app.core.logging import configurar_logging, registrar_peticion
from app.core.redis import create_redis
from app.core.security import JWTService
from app.modules.catalogos.adapters.api.routes import router as catalogos_router
from app.modules.estadisticas.adapters.api.routes import router as estadisticas_router
from app.modules.inventario.adapters.api.routes import router as inventario_router
from app.modules.proveedores.adapters.api.routes import router as proveedores_router
from app.modules.usuarios.adapters.api.routes import (
    auth_router,
    niveles_router,
    perfiles_router,
    tareas_permisos_router,
    tareas_router,
    usuarios_router,
)

API_PREFIX = "/api/v2"

# Mismos métodos y cabeceras que CORS_ALLOW_METHODS / CORS_ALLOW_HEADERS de Django.
CORS_METHODS = ["DELETE", "GET", "OPTIONS", "PATCH", "POST", "PUT"]
CORS_HEADERS = [
    "accept",
    "accept-encoding",
    "authorization",
    "content-type",
    "dnt",
    "origin",
    "user-agent",
    "x-csrftoken",
    "x-requested-with",
]


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()  # falla al arrancar si falta configuración

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        configurar_logging()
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
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=CORS_METHODS,
        allow_headers=CORS_HEADERS,
    )
    # Se añade después de CORS para quedar por fuera y poner X-Request-Id en todas.
    app.middleware("http")(registrar_peticion)
    registrar_manejadores(app)
    app.include_router(health.router, prefix=API_PREFIX)
    app.include_router(auth_router, prefix=API_PREFIX)
    app.include_router(usuarios_router, prefix=API_PREFIX)
    app.include_router(niveles_router, prefix=API_PREFIX)
    app.include_router(tareas_router, prefix=API_PREFIX)
    app.include_router(tareas_permisos_router, prefix=API_PREFIX)
    app.include_router(perfiles_router, prefix=API_PREFIX)
    app.include_router(proveedores_router, prefix=API_PREFIX)
    app.include_router(catalogos_router, prefix=API_PREFIX)
    app.include_router(inventario_router, prefix=API_PREFIX)
    app.include_router(estadisticas_router, prefix=API_PREFIX)
    return app


app = create_app()
