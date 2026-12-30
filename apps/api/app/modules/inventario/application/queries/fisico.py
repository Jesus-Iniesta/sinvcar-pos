"""Consultas de lectura para inventario físico (estinven y esdinven)."""

from collections.abc import Sequence
from datetime import datetime
from typing import Any

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.inventario.adapters.db.models import Escartic, Esdinven, Estinven
from app.shared.filtros import aplicar_busqueda_drf, aplicar_ordenamiento_drf

_COLUMNAS_ORDEN_ENCABEZADO = {
    "inconsecu": Estinven.inconsecu,
    "infechini": Estinven.infechini,
    "infechter": Estinven.infechter,
    "inperdida": Estinven.inperdida,
    "ingananci": Estinven.ingananci,
}

_COLUMNAS_ORDEN_DETALLE = {
    "infechhor": Esdinven.infechhor,
    "inarticul": Esdinven.inarticul,
    "incantida": Esdinven.incantida,
    "infechcom": Esdinven.infechcom,
}


def _aplicar_filtros_encabezado(
    stmt: Select[Any],
    *,
    inestado: bool | None,
    ina: bool | None,
    inb: bool | None,
    inc: bool | None,
    ind: bool | None,
    inconfigu: bool | None,
    search: str | None,
) -> Any:
    filtros: tuple[tuple[Any, bool | None], ...] = (
        (Estinven.inestado, inestado),
        (Estinven.ina, ina),
        (Estinven.inb, inb),
        (Estinven.inc, inc),
        (Estinven.ind, ind),
        (Estinven.inconfigu, inconfigu),
    )
    for columna, valor in filtros:
        if valor is True:
            stmt = stmt.where(columna.is_(True))
        elif valor is False:
            stmt = stmt.where(columna.is_(False))
    return aplicar_busqueda_drf(stmt, [Estinven.inconsecu, Estinven.inrespons], search)


async def listar_inventarios_fisicos(
    session: AsyncSession,
    *,
    inestado: bool | None = None,
    ina: bool | None = None,
    inb: bool | None = None,
    inc: bool | None = None,
    ind: bool | None = None,
    inconfigu: bool | None = None,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    total_detalles = (
        select(func.count())
        .select_from(Esdinven)
        .where(Esdinven.inconsinv == Estinven.inconsecu)
        .scalar_subquery()
    )
    stmt: Select[Any] = select(Estinven, total_detalles.label("total_detalles"))
    stmt = _aplicar_filtros_encabezado(
        stmt,
        inestado=inestado,
        ina=ina,
        inb=inb,
        inc=inc,
        ind=ind,
        inconfigu=inconfigu,
        search=search,
    )
    stmt = aplicar_ordenamiento_drf(
        stmt, _COLUMNAS_ORDEN_ENCABEZADO, ordering, ["-infechini", "-inconsecu"]
    )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    rows: Sequence[Any] = result.all()
    return rows


async def contar_inventarios_fisicos(
    session: AsyncSession,
    *,
    inestado: bool | None = None,
    ina: bool | None = None,
    inb: bool | None = None,
    inc: bool | None = None,
    ind: bool | None = None,
    inconfigu: bool | None = None,
    search: str | None = None,
) -> int:
    stmt: Select[Any] = select(func.count()).select_from(Estinven)
    stmt = _aplicar_filtros_encabezado(
        stmt,
        inestado=inestado,
        ina=ina,
        inb=inb,
        inc=inc,
        ind=ind,
        inconfigu=inconfigu,
        search=search,
    )
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_inventario_fisico(session: AsyncSession, inconsecu: str) -> Any:
    stmt = select(Estinven).where(Estinven.inconsecu == inconsecu)
    result = await session.execute(stmt)
    return result.scalars().first()


def _select_detalle() -> Any:
    return (
        select(Esdinven, Escartic.cardescri.label("cardescri_fallback"))
        .join(Estinven, Estinven.inconsecu == Esdinven.inconsinv)
        .outerjoin(Escartic, Escartic.carclave == Esdinven.inarticul)
    )


def _aplicar_filtros_detalle(
    stmt: Any,
    *,
    inconsinv: str | None,
    inestado: bool | None,
    inresulta: str | None,
    inarticul: str | None,
    search: str | None,
) -> Any:
    if inconsinv:
        stmt = stmt.where(Esdinven.inconsinv == inconsinv)
    if inestado is True:
        stmt = stmt.where(Esdinven.inestado.is_(True))
    elif inestado is False:
        stmt = stmt.where(Esdinven.inestado.is_(False))
    if inresulta:
        stmt = stmt.where(Esdinven.inresulta == inresulta)
    if inarticul:
        stmt = stmt.where(Esdinven.inarticul == inarticul)
    columnas = [
        Estinven.inconsecu,
        Esdinven.inarticul,
        Esdinven.indescri,
        Esdinven.inobserva,
    ]
    return aplicar_busqueda_drf(stmt, columnas, search)


async def listar_detalles_fisicos(
    session: AsyncSession,
    *,
    inconsinv: str | None = None,
    inestado: bool | None = None,
    inresulta: str | None = None,
    inarticul: str | None = None,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = _select_detalle()
    stmt = _aplicar_filtros_detalle(
        stmt,
        inconsinv=inconsinv,
        inestado=inestado,
        inresulta=inresulta,
        inarticul=inarticul,
        search=search,
    )
    stmt = aplicar_ordenamiento_drf(stmt, _COLUMNAS_ORDEN_DETALLE, ordering, ["-infechhor"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    rows: Sequence[Any] = result.all()
    return rows


async def contar_detalles_fisicos(
    session: AsyncSession,
    *,
    inconsinv: str | None = None,
    inestado: bool | None = None,
    inresulta: str | None = None,
    inarticul: str | None = None,
    search: str | None = None,
) -> int:
    stmt: Select[Any] = (
        select(func.count())
        .select_from(Esdinven)
        .join(Estinven, Estinven.inconsecu == Esdinven.inconsinv)
    )
    stmt = _aplicar_filtros_detalle(
        stmt,
        inconsinv=inconsinv,
        inestado=inestado,
        inresulta=inresulta,
        inarticul=inarticul,
        search=search,
    )
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_detalle_fisico(
    session: AsyncSession,
    inconsinv: str,
    infechhor: datetime,
    inarticul: str,
) -> Any:
    stmt = _select_detalle().where(
        Esdinven.inconsinv == inconsinv,
        Esdinven.infechhor == infechhor,
        Esdinven.inarticul == inarticul,
    )
    result = await session.execute(stmt)
    return result.first()
