"""Mensajes de error en el idioma que Django elegiría para la petición.

Django usa LocaleMiddleware con LANGUAGE_CODE='es-mx': responde en español por
defecto y en inglés si el cliente lo pide en Accept-Language. Las traducciones
son las que devuelven Django 5.2, DRF 3.15.2 y SimpleJWT 5.4.0 (capturadas con
gettext). Otros idiomas se responden en español (en Django saldrían traducidos).

La clave de cada mensaje es su texto original en inglés (el msgid de gettext).
"""

from collections.abc import Mapping
from dataclasses import dataclass, field
from typing import Literal

from fastapi import Request

Idioma = Literal["es", "en"]

ES: dict[str, str] = {
    # SimpleJWT
    "No active account found with the given credentials": (
        "La combinación de credenciales no tiene una cuenta activa"
    ),
    "Token is invalid or expired": "El token es inválido o ha expirado",
    "Token has no id": "El token no tiene id",
    "Token has no type": "El token no tiene tipo",
    "Token has wrong type": "El token tiene un tipo incorrecto",
    "Token has no '{}' claim": "El token no tiene el privilegio '{}'",
    "Token '{}' claim has expired": "El privilegio '{}' del token ha expirado",
    "Token is blacklisted": "El token está en lista negra",
    "Invalid algorithm specified": "Algoritmo especificado no válido",
    "Given token not valid for any token type": (
        "El token dado no es valido para ningun tipo de token"
    ),
    "Token contained no recognizable user identification": (
        "El token no contenía identificación de usuario reconocible"
    ),
    "User not found": "Usuario no encontrado",
    "User is inactive": "El usuario está inactivo",
    "Authorization header must contain two space-delimited values": (
        "El encabezado 'Authorization' debe contener valores delimitados por espacios"
    ),
    # DRF
    "Authentication credentials were not provided.": (
        "Las credenciales de autenticación no se proveyeron."
    ),
    "You do not have permission to perform this action.": (
        "Usted no tiene permiso para realizar esta acción."
    ),
    "Not found.": "No encontrado.",
    "Invalid page.": "Página inválida.",
    'Method "{method}" not allowed.': 'Método "{method}" no permitido.',
    "This field is required.": "Este campo es requerido.",
    "This field may not be blank.": "Este campo no puede estar en blanco.",
    "This field may not be null.": "Este campo no puede ser nulo.",
    "A valid integer is required.": "Se requiere un número entero válido.",
    "Must be a valid boolean.": "Debe ser un valor booleano válido.",
    "Invalid data. Expected a dictionary, but got {datatype}.": (
        "Datos inválidos. Se esperaba un diccionario pero es un {datatype}."
    ),
    'Unsupported media type "{media_type}" in request.': (
        'Tipo de medio "{media_type}" incompatible en la solicitud.'
    ),
    "A server error occurred.": "Se ha producido un error en el servidor.",
    # Sin traducción en Django (se quedan en inglés también en español):
    # "No active account found for the given token.", "Not a valid string.",
    # "JSON parse error - {detail}", "Token is blacklisted" (en TokenVerify).
}


@dataclass(frozen=True)
class Msg:
    """Mensaje traducible: `key` es el msgid en inglés; `args`/`kwargs` se formatean."""

    key: str
    args: tuple[object, ...] = ()
    kwargs: Mapping[str, object] = field(default_factory=dict)

    def render(self, idioma: Idioma) -> str:
        plantilla = ES.get(self.key, self.key) if idioma == "es" else self.key
        return plantilla.format(*self.args, **self.kwargs)


def _idiomas_aceptados(header: str) -> list[str]:
    candidatos: list[tuple[float, int, str]] = []
    for posicion, parte in enumerate(header.split(",")):
        partes = parte.strip().split(";")
        etiqueta = partes[0].strip().lower()
        if not etiqueta:
            continue
        calidad = 1.0
        for parametro in partes[1:]:
            nombre, _, valor = parametro.strip().partition("=")
            if nombre.strip() == "q":
                try:
                    calidad = float(valor)
                except ValueError:
                    calidad = 0.0
        if calidad > 0:
            candidatos.append((-calidad, posicion, etiqueta))
    return [etiqueta for _, _, etiqueta in sorted(candidatos)]


def idioma_de_cabecera(accept_language: str | None) -> Idioma:
    """Primer idioma aceptado (por calidad): inglés si es `en*`, si no español."""
    for etiqueta in _idiomas_aceptados(accept_language or ""):
        if etiqueta == "*":
            break
        return "en" if etiqueta.split("-")[0] == "en" else "es"
    return "es"


def idioma_de_peticion(request: Request) -> Idioma:
    return idioma_de_cabecera(request.headers.get("accept-language"))
