"""Formatos de salida iguales a los de DRF con la configuración de Sinvcar."""

from datetime import date, datetime
from decimal import Decimal
from zoneinfo import ZoneInfo

# settings.TIME_ZONE de Django. DRF convierte las fechas-hora a esta zona.
ZONA_LOCAL = ZoneInfo("America/Mexico_City")
DATETIME_FORMAT = "%Y-%m-%d %H:%M:%S"  # REST_FRAMEWORK['DATETIME_FORMAT']
DATE_FORMAT = "%Y-%m-%d"  # REST_FRAMEWORK['DATE_FORMAT']


def fecha_hora_drf(valor: datetime | None) -> str | None:
    if valor is None:
        return None
    if valor.tzinfo is not None:
        valor = valor.astimezone(ZONA_LOCAL)
    return valor.strftime(DATETIME_FORMAT)


def fecha_drf(valor: date | datetime | None) -> str | None:
    if valor is None:
        return None
    if isinstance(valor, datetime):
        if valor.tzinfo is not None:
            valor = valor.astimezone(ZONA_LOCAL)
        valor = valor.date()
    return valor.strftime(DATE_FORMAT)


def decimal_drf(valor: Decimal | None) -> str | None:
    """DRF serializa los campos Decimal como cadena; se replica aquí."""
    if valor is None:
        return None
    return str(valor)
