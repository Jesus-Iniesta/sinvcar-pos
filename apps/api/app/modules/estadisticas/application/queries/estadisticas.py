"""Consultas de lectura para estadísticas de ventas (estestve y esdevear)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.estadisticas.adapters.db.models import Esdevear, Estestve
from app.shared.filtros import aplicar_busqueda_drf, aplicar_ordenamiento_drf

_CAMPOS_LISTADO = (
    Estestve.evconsecu,
    Estestve.evestado,
    Estestve.evfechini,
    Estestve.evfechfin,
    Estestve.evtipoest,
    Estestve.evtotaven,
    Estestve.evtotacos,
    Estestve.evtotaper,
    Estestve.evtotaipe,
    Estestve.evtotaiga,
    Estestve.evtocankg,
    Estestve.evtocanpz,
)

_COLUMNAS_ORDEN_ESTADISTICAS = {
    "evconsecu": Estestve.evconsecu,
    "evfechini": Estestve.evfechini,
    "evfechfin": Estestve.evfechfin,
    "evtotaven": Estestve.evtotaven,
}

_COLUMNAS_ORDEN_DETALLES = {
    "eadescri": Esdevear.eadescri,
    "eaarticul": Esdevear.eaarticul,
}


def _filtrar_estadisticas(
    stmt: Any,
    *,
    evestado: bool | None = None,
    evtipoest: str | None = None,
    search: str | None = None,
) -> Any:
    if evestado is not None:
        stmt = stmt.where(Estestve.evestado == evestado)
    if evtipoest:
        stmt = stmt.where(Estestve.evtipoest == evtipoest)
    return aplicar_busqueda_drf(
        stmt,
        [Estestve.evconsecu, Estestve.evtipoest],
        search,
    )


def _filtrar_detalles(
    stmt: Any,
    *,
    eaconsest: str | None = None,
    eaarticul: str | None = None,
    eadescri: str | None = None,
) -> Any:
    if eaconsest:
        stmt = stmt.where(Esdevear.eaconsest == eaconsest)
    if eaarticul:
        stmt = stmt.where(Esdevear.eaarticul == eaarticul)
    if eadescri:
        stmt = stmt.where(Esdevear.eadescri == eadescri)
    return stmt


async def listar_estadisticas(
    session: AsyncSession,
    *,
    evestado: bool | None = None,
    evtipoest: str | None = None,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(*_CAMPOS_LISTADO)
    stmt = _filtrar_estadisticas(
        stmt,
        evestado=evestado,
        evtipoest=evtipoest,
        search=search,
    )
    stmt = aplicar_ordenamiento_drf(
        stmt,
        _COLUMNAS_ORDEN_ESTADISTICAS,
        ordering,
        ["-evfechini", "-evconsecu"],
    )
    offset = (max(1, page) - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.all()


async def contar_estadisticas(
    session: AsyncSession,
    *,
    evestado: bool | None = None,
    evtipoest: str | None = None,
    search: str | None = None,
) -> int:
    stmt = select(func.count()).select_from(Estestve)
    stmt = _filtrar_estadisticas(
        stmt,
        evestado=evestado,
        evtipoest=evtipoest,
        search=search,
    )
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_estadistica(session: AsyncSession, evconsecu: str) -> Any:
    stmt = select(Estestve).where(Estestve.evconsecu == evconsecu)
    result = await session.execute(stmt)
    return result.scalars().first()


async def listar_detalles_estadistica(
    session: AsyncSession,
    *,
    eaconsest: str | None = None,
    eaarticul: str | None = None,
    eadescri: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Esdevear)
    stmt = _filtrar_detalles(
        stmt,
        eaconsest=eaconsest,
        eaarticul=eaarticul,
        eadescri=eadescri,
    )
    stmt = aplicar_ordenamiento_drf(
        stmt,
        _COLUMNAS_ORDEN_DETALLES,
        ordering,
        ["eadescri", "eaarticul"],
    )
    offset = (max(1, page) - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_detalles_estadistica(
    session: AsyncSession,
    *,
    eaconsest: str | None = None,
    eaarticul: str | None = None,
    eadescri: str | None = None,
) -> int:
    stmt = select(func.count()).select_from(Esdevear)
    stmt = _filtrar_detalles(
        stmt,
        eaconsest=eaconsest,
        eaarticul=eaarticul,
        eadescri=eadescri,
    )
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_detalle_estadistica(
    session: AsyncSession,
    eaconsest: str,
    eadescri: str,
    eaarticul: str,
) -> Any:
    stmt = select(Esdevear).where(
        Esdevear.eaconsest == eaconsest,
        Esdevear.eadescri == eadescri,
        Esdevear.eaarticul == eaarticul,
    )
    result = await session.execute(stmt)
    return result.scalars().first()
