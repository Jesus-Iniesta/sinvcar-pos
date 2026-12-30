"""Re-exporta consultas del módulo estadísticas."""

from app.modules.estadisticas.application.queries.estadisticas import (
    contar_detalles_estadistica,
    contar_estadisticas,
    listar_detalles_estadistica,
    listar_estadisticas,
    obtener_detalle_estadistica,
    obtener_estadistica,
)

__all__ = [
    "contar_detalles_estadistica",
    "contar_estadisticas",
    "listar_detalles_estadistica",
    "listar_estadisticas",
    "obtener_detalle_estadistica",
    "obtener_estadistica",
]
