"""Consultas de lectura para usuarios del sistema (escusuar)."""

from collections.abc import Sequence
from typing import Any, cast

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.usuarios.adapters.db.models import Escnivus, Escusuar


async def listar_usuarios(
    session: AsyncSession,
    *,
    filtro_nivel: str | None = None,
    filtro_activo: bool | None = None,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    """Devuelve usuarios con filtros opcionales y paginación."""
    stmt = select(Escusuar, Escnivus.cnudescri).outerjoin(
        Escnivus, Escnivus.cnuclave == Escusuar.cunivusu
    )
    if filtro_nivel:
        stmt = stmt.where(Escusuar.cunivusu == filtro_nivel)
    if filtro_activo is not None:
        stmt = stmt.where(Escusuar.cusactivo == filtro_activo)
    if search:
        stmt = stmt.where(
            Escusuar.cusnombre.ilike(f"%{search}%") | Escusuar.cususuario.ilike(f"%{search}%")
        )
    stmt = stmt.order_by(Escusuar.cusclave)
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return cast(Sequence[Any], result.all())


async def contar_usuarios(
    session: AsyncSession,
    *,
    filtro_nivel: str | None = None,
    filtro_activo: bool | None = None,
    search: str | None = None,
) -> int:
    """Devuelve el total de usuarios con los mismos filtros."""
    stmt = select(func.count()).select_from(Escusuar)
    if filtro_nivel:
        stmt = stmt.where(Escusuar.cunivusu == filtro_nivel)
    if filtro_activo is not None:
        stmt = stmt.where(Escusuar.cusactivo == filtro_activo)
    if search:
        stmt = stmt.where(
            Escusuar.cusnombre.ilike(f"%{search}%") | Escusuar.cususuario.ilike(f"%{search}%")
        )
    result = await session.execute(stmt)
    return result.scalar() or 0


async def usuarios_activos(session: AsyncSession) -> Sequence[Any]:
    """Devuelve usuarios con cusactivo=True."""
    stmt = (
        select(Escusuar, Escnivus.cnudescri)
        .outerjoin(Escnivus, Escnivus.cnuclave == Escusuar.cunivusu)
        .where(Escusuar.cusactivo.is_(True))
        .order_by(Escusuar.cusclave)
    )
    result = await session.execute(stmt)
    return cast(Sequence[Any], result.all())


async def obtener_usuario(session: AsyncSession, cusclave: str) -> Any:
    """Devuelve un usuario por su clave."""
    stmt = select(Escusuar).where(Escusuar.cusclave == cusclave)
    result = await session.execute(stmt)
    return result.scalars().first()


async def perfil_actual(session: AsyncSession, username: str) -> Any:
    """Devuelve el perfil de un usuario por cususuario."""
    stmt = select(Escusuar).where(Escusuar.cususuario == username)
    result = await session.execute(stmt)
    return result.scalars().first()
