"""Consultas de lectura para perfiles de usuario (usuarios_perfilusuario)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.usuarios.adapters.db.models import AuthUser, PerfilUsuario


async def listar_perfiles(session: AsyncSession) -> Sequence[Any]:
    """Devuelve todos los perfiles con datos del usuario de Django."""
    stmt = (
        select(PerfilUsuario, AuthUser.username, AuthUser.email)
        .outerjoin(AuthUser, AuthUser.id == PerfilUsuario.user)
        .order_by(PerfilUsuario.id)
    )
    result = await session.execute(stmt)
    return result.all()
