"""Consultas de lectura para escalas de precios por almacén (esdplaes)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.inventario.adapters.db.models import Esdplaes


async def listar_escalas(
    session: AsyncSession,
    *,
    pealmacen: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Esdplaes)
    if pealmacen:
        stmt = stmt.where(Esdplaes.pealmacen == pealmacen)
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_escalas(session: AsyncSession, *, pealmacen: str | None = None) -> int:
    stmt = select(func.count()).select_from(Esdplaes)
    if pealmacen:
        stmt = stmt.where(Esdplaes.pealmacen == pealmacen)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_escala(session: AsyncSession, pealmacen: str) -> Any:
    stmt = select(Esdplaes).where(Esdplaes.pealmacen == pealmacen)
    result = await session.execute(stmt)
    return result.scalars().first()


async def listar_escalas_resumen(session: AsyncSession) -> Sequence[Any]:
    result = await session.execute(select(Esdplaes))
    return result.scalars().all()


async def total_escalas(session: AsyncSession) -> int:
    result = await session.execute(select(func.count()).select_from(Esdplaes))
    return result.scalar() or 0
