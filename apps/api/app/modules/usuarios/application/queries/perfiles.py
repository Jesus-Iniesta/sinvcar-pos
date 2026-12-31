"""Consultas de lectura para perfiles de usuario (usuarios_perfilusuario)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.usuarios.adapters.db.models import AuthUser, PerfilUsuario


async def listar_perfiles(
    session: AsyncSession, *, page: int = 1, page_size: int = 20
) -> Sequence[Any]:
    """Devuelve perfiles paginados con datos del usuario de Django."""
    stmt = (
        select(PerfilUsuario, AuthUser)
        .outerjoin(AuthUser, AuthUser.id == PerfilUsuario.user)
        .order_by(PerfilUsuario.id)
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await session.execute(stmt)
    return result.all()


async def contar_perfiles(session: AsyncSession) -> int:
    """Devuelve el total de perfiles."""
    result = await session.execute(select(func.count()).select_from(PerfilUsuario))
    return result.scalar() or 0
