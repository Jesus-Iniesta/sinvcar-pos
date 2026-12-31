"""Consultas de lectura para permisos de tareas (esdtarpe)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.usuarios.adapters.db.models import (
    Escnivus,
    Esctarea,
    Escusuar,
    Esdtarpe,
)
from app.modules.usuarios.domain.entities import CUSCLAVE_PLANTILLA
from app.modules.usuarios.ports import TareasCache, UsuariosQueries


async def listar_tareas_permisos(
    session: AsyncSession,
    *,
    filtro_usuario: str | None = None,
    filtro_tarea: str | None = None,
    filtro_nivel: str | None = None,
    filtro_usuario_alias: str | None = None,
    filtro_tarea_alias: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    """Devuelve permisos de tarea con joins y paginación."""
    stmt = (
        select(
            Esdtarpe,
            Esctarea.ctadescri,
            Escusuar.cusnombre,
            Esctarea.ctainterf,
            Esctarea.ctacomando,
            Esctarea.ctamodal,
            Esctarea.ctaedicio,
            Esctarea.ctaconsul,
        )
        .outerjoin(Esctarea, Esctarea.ctaclave == Esdtarpe.tpconstar)
        .outerjoin(Escusuar, Escusuar.cusclave == Esdtarpe.tpconsusu)
    )
    if filtro_usuario:
        stmt = stmt.where(Esdtarpe.tpconsusu == filtro_usuario)
    if filtro_tarea:
        stmt = stmt.where(Esdtarpe.tpconstar == filtro_tarea)
    if filtro_nivel:
        stmt = stmt.where(Esdtarpe.tpconsniv == filtro_nivel)
    if filtro_usuario_alias:
        stmt = stmt.where(Esdtarpe.tpconsusu == filtro_usuario_alias)
    if filtro_tarea_alias:
        stmt = stmt.where(Esdtarpe.tpconstar == filtro_tarea_alias)
    stmt = stmt.order_by(Esdtarpe.id)
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.all()


async def contar_tareas_permisos(
    session: AsyncSession,
    *,
    filtro_usuario: str | None = None,
    filtro_tarea: str | None = None,
    filtro_nivel: str | None = None,
    filtro_usuario_alias: str | None = None,
    filtro_tarea_alias: str | None = None,
) -> int:
    """Devuelve el total de permisos con los mismos filtros."""
    stmt = select(func.count()).select_from(Esdtarpe)
    if filtro_usuario:
        stmt = stmt.where(Esdtarpe.tpconsusu == filtro_usuario)
    if filtro_tarea:
        stmt = stmt.where(Esdtarpe.tpconstar == filtro_tarea)
    if filtro_nivel:
        stmt = stmt.where(Esdtarpe.tpconsniv == filtro_nivel)
    if filtro_usuario_alias:
        stmt = stmt.where(Esdtarpe.tpconsusu == filtro_usuario_alias)
    if filtro_tarea_alias:
        stmt = stmt.where(Esdtarpe.tpconstar == filtro_tarea_alias)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def mis_tareas_query(session: AsyncSession, cusclave: str | None) -> Sequence[Any]:
    """Devuelve permisos activos (tppermiso=True) de un usuario."""
    if cusclave is None or cusclave == CUSCLAVE_PLANTILLA:
        return []
    stmt = (
        select(Esdtarpe)
        .where(
            Esdtarpe.tpconsusu == cusclave,
            Esdtarpe.tppermiso.is_(True),
        )
        .order_by(Esdtarpe.id)
    )
    result = await session.execute(stmt)
    return result.scalars().all()


async def obtener_plantilla_query(session: AsyncSession, codnive: str) -> Sequence[str]:
    """Devuelve códigos de tareas de la plantilla para un nivel."""
    stmt = select(Esdtarpe.tpconstar).where(
        Esdtarpe.tpconsusu == CUSCLAVE_PLANTILLA,
        Esdtarpe.tpconsniv == codnive,
        Esdtarpe.tppermiso.is_(True),
    )
    result = await session.execute(stmt)
    return result.scalars().all()


async def niveles_por_tarea_query(session: AsyncSession, codtare: str) -> Sequence[tuple[str, str]]:
    """Devuelve niveles con permiso para una tarea (solo plantilla)."""
    stmt = (
        select(Escnivus.cnuclave, Escnivus.cnudescri)
        .join(Esdtarpe, Esdtarpe.tpconsniv == Escnivus.cnuclave)
        .where(
            Esdtarpe.tpconstar == codtare,
            Esdtarpe.tpconsusu == CUSCLAVE_PLANTILLA,
            Esdtarpe.tppermiso.is_(True),
        )
    )
    result = await session.execute(stmt)
    return result.all()


async def usuarios_por_tarea_query(
    session: AsyncSession, codtare: str
) -> Sequence[tuple[str, str, str, str | None, str | None]]:
    """Devuelve usuarios reales con permiso para una tarea (excluye plantilla)."""
    stmt = (
        select(
            Escusuar.cusclave,
            Escusuar.cusnombre,
            Escusuar.cusapelli,
            Escnivus.cnuclave,
            Escnivus.cnudescri,
        )
        .join(Esdtarpe, Esdtarpe.tpconsusu == Escusuar.cusclave)
        .outerjoin(Escnivus, Escnivus.cnuclave == Escusuar.cunivusu)
        .where(
            Esdtarpe.tpconstar == codtare,
            Esdtarpe.tppermiso.is_(True),
            Esdtarpe.tpconsusu != CUSCLAVE_PLANTILLA,
        )
    )
    result = await session.execute(stmt)
    return result.all()


async def tiene_tarea(
    queries: UsuariosQueries,
    cache: TareasCache,
    cusclave: str | None,
    ctaclave: str,
) -> bool:
    """Permiso de negocio: misma regla que `mis_tareas` (por usuario, no por nivel).

    Un usuario sin fila en escusuar no tiene tareas (como `get_tareas` en Django).
    El resultado se cachea por usuario.
    """
    if cusclave is None or cusclave == CUSCLAVE_PLANTILLA:
        return False
    tareas = await cache.obtener(cusclave)
    if tareas is None:
        tareas = await queries.tareas_permitidas(cusclave)
        await cache.guardar(cusclave, tareas)
    return ctaclave in tareas
