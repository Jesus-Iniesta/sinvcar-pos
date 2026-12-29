"""Logs en JSON con id de petición.

Cada petición recibe un `X-Request-Id` (el que envíe el cliente o uno nuevo) y
lo propaga a los logs mediante un `ContextVar`. El middleware registra una
línea JSON con método, ruta, código de estado y duración.
"""

import contextvars
import json
import logging
import time
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import Request, Response

request_id_var: contextvars.ContextVar[str | None] = contextvars.ContextVar(
    "request_id", default=None
)

logger = logging.getLogger("app.request")

_REQUEST_ID_HEADER = "X-Request-Id"
_CAMPOS_EXTRA = ("method", "path", "status_code", "duration_ms")


class JsonFormatter(logging.Formatter):
    """Formatea cada registro como una línea JSON."""

    def format(self, record: logging.LogRecord) -> str:
        datos: dict[str, object] = {
            "timestamp": datetime.fromtimestamp(record.created, UTC).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        request_id = getattr(record, "request_id", None) or request_id_var.get()
        if request_id:
            datos["request_id"] = request_id
        for campo in _CAMPOS_EXTRA:
            valor = getattr(record, campo, None)
            if valor is not None:
                datos[campo] = valor
        if record.exc_info:
            datos["exception"] = self.formatException(record.exc_info)
        return json.dumps(datos, ensure_ascii=False, default=str)


def configurar_logging(nivel: int = logging.INFO) -> None:
    """Configura el logging raíz en JSON (idempotente por handler)."""
    root = logging.getLogger()
    root.setLevel(nivel)
    handler = next((h for h in root.handlers if getattr(h, "_sinvcar_json", False)), None)
    if handler is None:
        handler = logging.StreamHandler()
        handler.setFormatter(JsonFormatter())
        handler._sinvcar_json = True  # type: ignore[attr-defined]
        root.addHandler(handler)


async def registrar_peticion(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Middleware: asigna request id, mide la petición y la registra en JSON."""
    request_id = request.headers.get(_REQUEST_ID_HEADER) or uuid4().hex
    token = request_id_var.set(request_id)
    request.state.request_id = request_id
    inicio = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        logger.exception(
            "Petición fallida",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "duration_ms": round((time.perf_counter() - inicio) * 1000, 2),
            },
        )
        raise
    finally:
        request_id_var.reset(token)
    response.headers[_REQUEST_ID_HEADER] = request_id
    logger.info(
        "Petición completada",
        extra={
            "request_id": request_id,
            "method": request.method,
            "path": request.url.path,
            "status_code": response.status_code,
            "duration_ms": round((time.perf_counter() - inicio) * 1000, 2),
        },
    )
    return response
