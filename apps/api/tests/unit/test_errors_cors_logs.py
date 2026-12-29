"""Errores con formato DRF, CORS y logs JSON con id de petición (paso 0.4)."""

import json
import logging
from collections.abc import AsyncIterator
from typing import Any

import pytest
from fastapi import FastAPI
from httpx import ASGITransport, AsyncClient
from pydantic import BaseModel

from app.core.config import Settings
from app.core.logging import JsonFormatter
from app.main import create_app
from tests.fixtures.django_ref import CLAVE_FICTICIA

ES = {"Accept-Language": "es-MX,es;q=0.9"}


class Cuerpo(BaseModel):
    nombre: str


async def _validar(cuerpo: Cuerpo) -> dict[str, str]:
    return cuerpo.model_dump()


async def _fallar() -> dict[str, str]:
    raise RuntimeError("fallo de prueba")


@pytest.fixture
async def cliente() -> AsyncIterator[AsyncClient]:
    valores: dict[str, Any] = {
        "DATABASE_URL": "postgresql+asyncpg://test:test@localhost:55432/test",
        "REDIS_URL": "redis://localhost:56379/15",
        "JWT_SIGNING_KEY": CLAVE_FICTICIA,
        "CORS_ORIGINS": ["http://localhost:5173"],
    }
    settings = Settings(_env_file=None, **valores)
    app: FastAPI = create_app(settings)
    app.add_api_route("/api/v2/_test/validar", _validar, methods=["POST"])
    app.add_api_route("/api/v2/_test/fallar", _fallar, methods=["GET"])
    async with (
        app.router.lifespan_context(app),
        AsyncClient(
            transport=ASGITransport(app=app, raise_app_exceptions=False),
            base_url="http://test",
        ) as client,
    ):
        yield client


async def test_404_formato_drf_en_espanol_e_ingles(cliente: AsyncClient) -> None:
    resp = await cliente.get("/api/v2/no-existe", headers=ES)
    assert resp.status_code == 404
    assert resp.json() == {"detail": "No encontrado."}
    assert resp.headers["x-request-id"]

    resp = await cliente.get("/api/v2/no-existe", headers={"Accept-Language": "en"})
    assert resp.json() == {"detail": "Not found."}


async def test_405_formato_drf(cliente: AsyncClient) -> None:
    resp = await cliente.get("/api/v2/auth/token", headers=ES)
    assert resp.status_code == 405
    assert resp.json() == {"detail": 'Método "GET" no permitido.'}


async def test_validacion_400_como_drf(cliente: AsyncClient) -> None:
    resp = await cliente.post("/api/v2/_test/validar", json={}, headers=ES)
    assert resp.status_code == 400
    assert resp.json() == {"nombre": ["Este campo es requerido."]}

    resp = await cliente.post("/api/v2/_test/validar", json={"nombre": 12}, headers=ES)
    assert resp.status_code == 400
    assert resp.json() == {"nombre": ["Not a valid string."]}


async def test_500_sin_exponer_traza(cliente: AsyncClient) -> None:
    resp = await cliente.get("/api/v2/_test/fallar", headers=ES)
    assert resp.status_code == 500
    assert resp.json() == {"detail": "Se ha producido un error en el servidor."}
    assert resp.headers["x-request-id"]


async def test_cors_preflight(cliente: AsyncClient) -> None:
    resp = await cliente.options(
        "/api/v2/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert resp.status_code == 200
    assert resp.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert resp.headers["access-control-allow-credentials"] == "true"
    assert resp.headers["x-request-id"]


async def test_origen_no_permitido_sin_cabecera_cors(cliente: AsyncClient) -> None:
    resp = await cliente.get("/api/v2/no-existe", headers={**ES, "Origin": "http://otro.test"})
    assert resp.status_code == 404
    assert "access-control-allow-origin" not in resp.headers


class _Capturador(logging.Handler):
    def __init__(self) -> None:
        super().__init__()
        self.registros: list[logging.LogRecord] = []

    def emit(self, record: logging.LogRecord) -> None:
        self.registros.append(record)


async def test_log_json_con_request_id(cliente: AsyncClient) -> None:
    capturador = _Capturador()
    logger = logging.getLogger("app.request")
    logger.addHandler(capturador)
    try:
        resp = await cliente.get("/api/v2/no-existe", headers={"X-Request-Id": "abc123"})
    finally:
        logger.removeHandler(capturador)

    assert resp.headers["x-request-id"] == "abc123"
    registro = capturador.registros[-1]
    assert getattr(registro, "request_id") == "abc123"  # noqa: B009
    datos = json.loads(JsonFormatter().format(registro))
    assert datos["request_id"] == "abc123"
    assert datos["level"] == "INFO"
    assert datos["method"] == "GET"
    assert datos["path"] == "/api/v2/no-existe"
    assert datos["status_code"] == 404
    assert isinstance(datos["duration_ms"], float)
