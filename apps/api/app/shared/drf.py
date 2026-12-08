"""Lectura del cuerpo y validación de campos con los mismos errores que DRF 3.15.

Se usa en endpoints donde el contrato exige reproducir los 400 de DRF (por
ejemplo los de SimpleJWT), en lugar de los 422 de FastAPI.
"""

import json
from collections.abc import Sequence
from typing import Any
from urllib.parse import parse_qsl

from fastapi import Request, status

from app.core.errors import ApiError, validation_error
from app.core.i18n import Msg

_FORM = "application/x-www-form-urlencoded"


async def leer_cuerpo(request: Request) -> dict[str, Any]:
    """`request.data` de DRF con JSONParser y FormParser.

    - Cuerpo vacío: `{}`.
    - JSON mal formado: 400 `{"detail": "JSON parse error - ..."}`.
    - Otro Content-Type con cuerpo: 415.
    - Un JSON que no es objeto: 400 `non_field_errors` (lo hace el serializer).
    """
    cuerpo = await request.body()
    if not cuerpo:
        return {}
    media_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if media_type == "application/json" or media_type.endswith("+json"):
        try:
            datos = json.loads(cuerpo.decode("utf-8"))
        except (ValueError, UnicodeDecodeError) as exc:
            raise ApiError(
                status.HTTP_400_BAD_REQUEST,
                {"detail": Msg("JSON parse error - {detail}", kwargs={"detail": str(exc)})},
            ) from exc
    elif media_type == _FORM:
        datos = dict(parse_qsl(cuerpo.decode("utf-8"), keep_blank_values=True))
    else:
        raise ApiError(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            {
                "detail": Msg(
                    'Unsupported media type "{media_type}" in request.',
                    kwargs={"media_type": request.headers.get("content-type", "")},
                )
            },
        )
    if not isinstance(datos, dict):
        raise validation_error(
            {
                "non_field_errors": [
                    Msg(
                        "Invalid data. Expected a dictionary, but got {datatype}.",
                        kwargs={"datatype": type(datos).__name__},
                    )
                ]
            }
        )
    return datos


def validar_char_fields(datos: dict[str, Any], campos: Sequence[str]) -> dict[str, str]:
    """`serializers.CharField()` obligatorio, sin blancos y con trim (por defecto en DRF).

    Los errores salen en el orden de `campos`, como los declara el serializer.
    """
    validos: dict[str, str] = {}
    errores: dict[str, list[Msg]] = {}
    for campo in campos:
        if campo not in datos:
            errores[campo] = [Msg("This field is required.")]
            continue
        valor = datos[campo]
        if valor is None:
            errores[campo] = [Msg("This field may not be null.")]
        elif valor == "" or str(valor).strip() == "":
            errores[campo] = [Msg("This field may not be blank.")]
        elif isinstance(valor, bool) or not isinstance(valor, str | int | float):
            errores[campo] = [Msg("Not a valid string.")]
        else:
            validos[campo] = str(valor).strip()
    if errores:
        raise validation_error(errores)
    return validos
