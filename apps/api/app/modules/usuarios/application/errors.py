"""Errores del módulo usuarios que la capa API traduce a respuestas DRF."""

from app.core.i18n import Msg


class ErrorAutenticacion(Exception):
    """401 de DRF/SimpleJWT: `{"detail": mensaje, "code": code}` (code opcional)."""

    def __init__(self, mensaje: Msg, code: str | None = None) -> None:
        super().__init__(mensaje.key)
        self.mensaje = mensaje
        self.code = code


class CredencialesInvalidas(ErrorAutenticacion):
    def __init__(self) -> None:
        super().__init__(Msg("No active account found with the given credentials"))


class CuentaInactivaParaToken(ErrorAutenticacion):
    def __init__(self) -> None:
        super().__init__(Msg("No active account found for the given token."))


class TokenRevocadoEnVerify(Exception):
    """TokenVerifySerializer con blacklist: 400 `{"non_field_errors": [...]}`."""


class UsuarioNoEncontrado(Exception):
    """El usuario autenticado no tiene fila en escusuar (404 en Django)."""
