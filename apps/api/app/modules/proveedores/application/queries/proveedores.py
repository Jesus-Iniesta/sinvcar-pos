"""Consultas de lectura para proveedores (escprove)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.proveedores.adapters.db.models import Escprove


async def listar_proveedores(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    """Devuelve proveedores con búsqueda opcional y paginación."""
    stmt = select(Escprove).order_by(Escprove.cprnombre)
    if search:
        stmt = stmt.where(
            Escprove.cprnombre.ilike(f"%{search}%")
            | Escprove.cprrfc.ilike(f"%{search}%")
            | Escprove.cpremail.ilike(f"%{search}%")
        )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_proveedores(session: AsyncSession, *, search: str | None = None) -> int:
    """Devuelve el total de proveedores con búsqueda opcional."""
    stmt = select(func.count()).select_from(Escprove)
    if search:
        stmt = stmt.where(
            Escprove.cprnombre.ilike(f"%{search}%")
            | Escprove.cprrfc.ilike(f"%{search}%")
            | Escprove.cpremail.ilike(f"%{search}%")
        )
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
