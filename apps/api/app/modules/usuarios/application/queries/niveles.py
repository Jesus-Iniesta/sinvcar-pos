"""Consultas de lectura para niveles de usuario (escnivus)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.usuarios.adapters.db.models import Escnivus


async def listar_niveles(session: AsyncSession) -> Sequence[Any]:
    """Devuelve todos los niveles ordenados por clave."""
    stmt = select(Escnivus).order_by(Escnivus.cnuclave)
    result = await session.execute(stmt)
    return result.scalars().all()


async def obtener_nivel(session: AsyncSession, cnuclave: str) -> Any:
    """Devuelve un nivel por su clave."""
    stmt = select(Escnivus).where(Escnivus.cnuclave == cnuclave)
    result = await session.execute(stmt)
    return result.scalars().first()
