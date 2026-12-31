"""Consultas de lectura para proveedores (escprove)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.proveedores.adapters.db.models import Escprove
from app.shared.filtros import aplicar_busqueda_drf, aplicar_ordenamiento_drf

_BUSQUEDA_PROVEEDORES = [Escprove.cprnombre, Escprove.cprrfc, Escprove.cpremail]
_ORDEN_PROVEEDORES = {"cprnombre": Escprove.cprnombre, "cprclave": Escprove.cprclave}


async def listar_proveedores(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    """Devuelve proveedores con búsqueda, orden y paginación opcionales."""
    stmt = select(Escprove)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_PROVEEDORES, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_PROVEEDORES, ordering, ["cprnombre"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_proveedores(session: AsyncSession, *, search: str | None = None) -> int:
    """Devuelve el total de proveedores con el mismo filtro de búsqueda."""
    stmt = select(func.count()).select_from(Escprove)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_PROVEEDORES, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_proveedor(session: AsyncSession, cprclave: str) -> Any:
    """Devuelve un proveedor por su clave."""
    stmt = select(Escprove).where(Escprove.cprclave == cprclave)
    result = await session.execute(stmt)
    return result.scalars().first()


async def buscar_proveedor_por_rfc(session: AsyncSession, rfc: str) -> Any:
    """Devuelve un proveedor por su RFC (búsqueda exacta, mayúsculas)."""
    stmt = select(Escprove).where(Escprove.cprrfc == rfc)
    result = await session.execute(stmt)
    return result.scalars().first()
