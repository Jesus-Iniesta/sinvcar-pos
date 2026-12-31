"""Consultas de lectura para tareas (esctarea)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.usuarios.adapters.db.models import Esctarea
from app.shared.filtros import aplicar_busqueda_drf


async def listar_tareas(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    """Devuelve todas las tareas con búsqueda opcional y paginación."""
    stmt = select(Esctarea)
    stmt = aplicar_busqueda_drf(stmt, [Esctarea.ctadescri], search)
    stmt = stmt.order_by(Esctarea.ctaclave)
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_tareas(session: AsyncSession, *, search: str | None = None) -> int:
    """Devuelve el total de tareas con búsqueda opcional."""
    stmt = select(func.count()).select_from(Esctarea)
    stmt = aplicar_busqueda_drf(stmt, [Esctarea.ctadescri], search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_tarea(session: AsyncSession, ctaclave: str) -> Any:
    """Devuelve una tarea por su clave."""
    stmt = select(Esctarea).where(Esctarea.ctaclave == ctaclave)
    result = await session.execute(stmt)
    return result.scalars().first()
