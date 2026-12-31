"""Errores con el mismo formato y códigos HTTP que DRF.

`ApiError` lleva un cuerpo JSON que puede contener `Msg` en cualquier nivel;
el manejador los traduce al idioma de la petición. También se reproducen los
404, 405, la validación (400 en lugar del 422 de FastAPI) y el 500 de DRF.
"""

import logging
from collections.abc import Mapping, Sequence
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.i18n import Idioma, Msg, idioma_de_peticion

logger = logging.getLogger(__name__)

WWW_AUTHENTICATE = 'Bearer realm="api"'

# Traducción de los códigos de error de Pydantic/FastAPI a mensajes de DRF.
_MENSAJES_VALIDACION: dict[str, Msg] = {
    "missing": Msg("This field is required."),
    "string_type": Msg("Not a valid string."),
    "int_parsing": Msg("A valid integer is required."),
    "int_type": Msg("A valid integer is required."),
    "bool_parsing": Msg("Must be a valid boolean."),
    "bool_type": Msg("Must be a valid boolean."),
}

Cuerpo = Mapping[str, Any]


class ApiError(Exception):
    def __init__(
        self,
        status_code: int,
        body: Cuerpo,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        super().__init__(status_code, body)
        self.status_code = status_code
        self.body = body
        self.headers = dict(headers or {})


def detail(mensaje: Msg | str, code: str | None = None, **extra: object) -> dict[str, object]:
    cuerpo: dict[str, object] = {"detail": mensaje}
    if code is not None:
        cuerpo["code"] = code
    cuerpo.update(extra)
    return cuerpo


def not_authenticated() -> ApiError:
    """401 de DRF cuando no hay credenciales (NotAuthenticated)."""
    return ApiError(
        status.HTTP_401_UNAUTHORIZED,
        detail(Msg("Authentication credentials were not provided.")),
        headers={"WWW-Authenticate": WWW_AUTHENTICATE},
    )


def authentication_failed(body: Cuerpo) -> ApiError:
    """401 de DRF/SimpleJWT (AuthenticationFailed / InvalidToken)."""
    return ApiError(
        status.HTTP_401_UNAUTHORIZED, body, headers={"WWW-Authenticate": WWW_AUTHENTICATE}
    )


def permission_denied() -> ApiError:
    return ApiError(
        status.HTTP_403_FORBIDDEN,
        detail(Msg("You do not have permission to perform this action.")),
    )


def validation_error(errores: Cuerpo) -> ApiError:
    return ApiError(status.HTTP_400_BAD_REQUEST, errores)


def not_found() -> ApiError:
    return ApiError(status.HTTP_404_NOT_FOUND, detail(Msg("Not found.")))


def not_found_modelo(modelo: str) -> ApiError:
    """404 de `get_object_or_404` de DRF con el nombre del modelo."""
    return ApiError(
        status.HTTP_404_NOT_FOUND,
        {"detail": f"No {modelo} matches the given query."},
    )


def method_not_allowed(method: str) -> ApiError:
    return ApiError(
        status.HTTP_405_METHOD_NOT_ALLOWED,
        detail(Msg('Method "{method}" not allowed.', kwargs={"method": method})),
    )


def traducir(valor: object, idioma: Idioma) -> object:
    if isinstance(valor, Msg):
        return valor.render(idioma)
    if isinstance(valor, Mapping):
        return {k: traducir(v, idioma) for k, v in valor.items()}
    if isinstance(valor, Sequence) and not isinstance(valor, str):
        return [traducir(v, idioma) for v in valor]
    return valor


async def manejar_api_error(request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, ApiError):  # pragma: no cover - solo se registra para ApiError
        raise exc
    return JSONResponse(
        traducir(exc.body, idioma_de_peticion(request)),
        status_code=exc.status_code,
        headers=exc.headers,
    )


async def manejar_http_error(request: Request, exc: Exception) -> JSONResponse:
    """404, 405 y cualquier HTTPException con el cuerpo `{"detail": ...}` de DRF."""
    if not isinstance(exc, StarletteHTTPException):  # pragma: no cover
        raise exc
    if exc.status_code == status.HTTP_404_NOT_FOUND:
        cuerpo: Cuerpo = detail(Msg("Not found."))
    elif exc.status_code == status.HTTP_405_METHOD_NOT_ALLOWED:
        cuerpo = detail(Msg('Method "{method}" not allowed.', kwargs={"method": request.method}))
    else:
        cuerpo = {"detail": exc.detail}
    return JSONResponse(
        traducir(cuerpo, idioma_de_peticion(request)),
        status_code=exc.status_code,
        headers=exc.headers,
    )


def _errores_validacion(exc: RequestValidationError) -> dict[str, list[Msg]]:
    errores: dict[str, list[Msg]] = {}
    for detalle in exc.errors():
        loc = list(detalle.get("loc", ()))
        if loc and loc[0] in {"body", "query", "path", "header", "cookie"}:
            loc = loc[1:]
        campo = ".".join(str(parte) for parte in loc) or "non_field_errors"
        tipo = str(detalle.get("type", ""))
        mensaje = _MENSAJES_VALIDACION.get(tipo, Msg(str(detalle.get("msg", ""))))
        errores.setdefault(campo, []).append(mensaje)
    return errores


async def manejar_validacion(request: Request, exc: Exception) -> JSONResponse:
    """400 de validación con el formato por campo de DRF (no el 422 de FastAPI)."""
    if not isinstance(exc, RequestValidationError):  # pragma: no cover
        raise exc
    for detalle in exc.errors():
        loc = list(detalle.get("loc", ()))
        if (
            len(loc) == 2
            and loc[0] == "query"
            and loc[1] == "page"
            and str(detalle.get("type", "")).startswith("int_")
        ):
            return JSONResponse(
                traducir(detail(Msg("Invalid page.")), idioma_de_peticion(request)),
                status_code=status.HTTP_404_NOT_FOUND,
            )
    return JSONResponse(
        traducir(_errores_validacion(exc), idioma_de_peticion(request)),
        status_code=status.HTTP_400_BAD_REQUEST,
    )


async def manejar_excepcion(request: Request, exc: Exception) -> JSONResponse:
    """500 de DRF sin exponer la traza al cliente."""
    logger.error("Error no controlado en %s %s", request.method, request.url.path, exc_info=exc)
    headers: dict[str, str] = {}
    request_id = getattr(request.state, "request_id", None)
    if request_id:
        headers["X-Request-Id"] = request_id
    return JSONResponse(
        traducir(detail(Msg("A server error occurred.")), idioma_de_peticion(request)),
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        headers=headers,
    )


def registrar_manejadores(app: FastAPI) -> None:
    app.add_exception_handler(ApiError, manejar_api_error)
    app.add_exception_handler(StarletteHTTPException, manejar_http_error)
    app.add_exception_handler(RequestValidationError, manejar_validacion)
    app.add_exception_handler(Exception, manejar_excepcion)
