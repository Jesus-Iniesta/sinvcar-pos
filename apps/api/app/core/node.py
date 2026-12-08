"""Rol del nodo (CENTRAL o TIENDA), detectado desde la base como lo hace Django.

Réplica de `apps.sincronizacion.utils.detect_sync_node_role` y de
`config.settings.get_sync_node_role` (sinvcar-main):

- Se busca el almacén maestro del servidor: `esdplaes.pealmaser = true`.
- Si no hay exactamente uno, o no tiene `pemastnub`, la configuración es inválida.
- `pemastnub == pealmacen` → CENTRAL; si no → TIENDA.
- Si la detección falla por cualquier motivo, Django registra un aviso y usa
  CENTRAL. Aquí igual, pero el valor por defecto no se guarda en caché para que
  se vuelva a intentar en la siguiente llamada.

Se consulta con SQL directo para no importar modelos de un módulo desde `core`.
"""

import logging
from typing import Literal

from fastapi import Request
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

logger = logging.getLogger(__name__)

NodeRole = Literal["CENTRAL", "TIENDA"]
DEFAULT_ROLE: NodeRole = "CENTRAL"

_MASTER_QUERY = text("SELECT pealmacen, pemastnub FROM esdplaes WHERE pealmaser = true LIMIT 2")


class NodeRoleConfigError(Exception):
    """La configuración de `esdplaes` no permite determinar el rol."""


def role_from_master_rows(rows: list[tuple[str, str | None]]) -> NodeRole:
    if not rows:
        raise NodeRoleConfigError(
            "No hay almacén maestro en esdplaes (pealmaser=true). Configura uno como maestro."
        )
    if len(rows) > 1:
        raise NodeRoleConfigError(
            "Hay varios almacenes maestros en esdplaes (pealmaser=true). "
            "Solo puede haber uno por servidor."
        )
    pealmacen, pemastnub = rows[0]
    if not pemastnub:
        raise NodeRoleConfigError(
            f"El almacén maestro {pealmacen} no tiene pemastnub; es obligatorio para el rol."
        )
    return "CENTRAL" if pemastnub == pealmacen else "TIENDA"


async def detect_node_role(engine: AsyncEngine) -> NodeRole:
    async with engine.connect() as conn:
        result = await conn.execute(_MASTER_QUERY)
        rows = [(row.pealmacen, row.pemastnub) for row in result]
    return role_from_master_rows(rows)


async def get_node_role(request: Request) -> NodeRole:
    """Dependencia: devuelve el rol, detectándolo la primera vez que tiene éxito."""
    cached: NodeRole | None = getattr(request.app.state, "node_role", None)
    if cached is not None:
        return cached
    try:
        role = await detect_node_role(request.app.state.engine)
    except Exception as exc:
        logger.warning("No se pudo detectar el rol del nodo: %s. Se usa CENTRAL.", exc)
        return DEFAULT_ROLE
    request.app.state.node_role = role
    return role
