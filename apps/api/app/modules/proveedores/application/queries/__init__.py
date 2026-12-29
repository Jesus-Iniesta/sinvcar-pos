"""Re-exporta consultas del módulo proveedores."""

from app.modules.proveedores.application.queries.proveedores import (
    buscar_proveedor_por_rfc,
    contar_proveedores,
    listar_proveedores,
    obtener_proveedor,
)

__all__ = [
    "buscar_proveedor_por_rfc",
    "contar_proveedores",
    "listar_proveedores",
    "obtener_proveedor",
]
