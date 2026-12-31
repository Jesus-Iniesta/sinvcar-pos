"""Consultas de lectura para niveles de usuario (escnivus)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.usuarios.adapters.db.models import Escnivus
from app.shared.filtros import aplicar_busqueda_drf


async def listar_niveles(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    """Devuelve niveles con búsqueda opcional y paginación."""
    stmt = select(Escnivus)
    stmt = aplicar_busqueda_drf(stmt, [Escnivus.cnudescri], search)
    stmt = stmt.order_by(Escnivus.cnuclave).offset((page - 1) * page_size).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_niveles(session: AsyncSession, *, search: str | None = None) -> int:
    """Devuelve el total de niveles con el mismo filtro de búsqueda."""
    stmt = select(func.count()).select_from(Escnivus)
    stmt = aplicar_busqueda_drf(stmt, [Escnivus.cnudescri], search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_nivel(session: AsyncSession, cnuclave: str) -> Any:
    """Devuelve un nivel por su clave."""
    stmt = select(Escnivus).where(Escnivus.cnuclave == cnuclave)
    result = await session.execute(stmt)
    return result.scalars().first()
