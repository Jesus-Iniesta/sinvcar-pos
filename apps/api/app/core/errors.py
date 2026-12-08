"""Errores con el mismo formato y códigos HTTP que DRF.

`ApiError` lleva un cuerpo JSON que puede contener `Msg` en cualquier nivel;
el manejador los traduce al idioma de la petición. El paso 0.4 amplía esto a
404, 405, validación y errores no controlados.
"""

from collections.abc import Mapping, Sequence
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.core.i18n import Idioma, Msg, idioma_de_peticion

WWW_AUTHENTICATE = 'Bearer realm="api"'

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


def registrar_manejadores(app: FastAPI) -> None:
    app.add_exception_handler(ApiError, manejar_api_error)
