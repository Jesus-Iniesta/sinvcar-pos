"""Consultas de lectura para artículos (escartic)."""

from collections.abc import Sequence
from decimal import Decimal
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.inventario.adapters.db.models import (
    Escartic,
    Escmarca,
    Escunime,
    Esdartal,
)
from app.shared.filtros import aplicar_busqueda_drf, aplicar_ordenamiento_drf

_COLUMNAS_BUSQUEDA = [Escartic.cardescri, Escartic.carcodbar, Escartic.carclave]
_COLUMNAS_ORDEN = {
    "cardescri": Escartic.cardescri,
    "carclave": Escartic.carclave,
}


def _select_articulo() -> Any:
    return (
        select(Escartic, Escmarca.cmadescri, Escunime.cumdescri)
        .join(Escmarca, Escmarca.cmaclave == Escartic.carmarca)
        .join(Escunime, Escunime.cumclave == Escartic.carunimed)
    )


async def listar_articulos(
    session: AsyncSession,
    *,
    search: str | None = None,
    carmarca: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = _select_articulo()
    stmt = aplicar_busqueda_drf(stmt, _COLUMNAS_BUSQUEDA, search)
    if carmarca:
        stmt = stmt.where(Escartic.carmarca == carmarca)
    stmt = aplicar_ordenamiento_drf(stmt, _COLUMNAS_ORDEN, ordering, ["-carclave"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    rows: Sequence[Any] = result.all()
    return rows


async def contar_articulos(
    session: AsyncSession,
    *,
    search: str | None = None,
    carmarca: str | None = None,
) -> int:
    stmt = select(func.count()).select_from(Escartic)
    stmt = aplicar_busqueda_drf(stmt, _COLUMNAS_BUSQUEDA, search)
    if carmarca:
        stmt = stmt.where(Escartic.carmarca == carmarca)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_articulo(session: AsyncSession, carclave: str) -> Any:
    stmt = _select_articulo().where(Escartic.carclave == carclave)
    result = await session.execute(stmt)
    return result.first()


async def buscar_articulo_por_codigo(session: AsyncSession, codigo: str) -> Any:
    stmt = _select_articulo().where(Escartic.carcodbar == codigo)
    result = await session.execute(stmt)
    return result.first()


async def articulos_bajo_stock(session: AsyncSession, minimo: float) -> Sequence[Any]:
    subconsulta = select(Esdartal.aaarticul).where(
        Esdartal.aaactivo.is_(True),
        Esdartal.aaestock <= minimo,
    )
    stmt = _select_articulo().where(Escartic.carclave.in_(subconsulta))
    result = await session.execute(stmt)
    rows: Sequence[Any] = result.all()
    return rows


async def articulos_inactivos(session: AsyncSession) -> Sequence[Any]:
    subconsulta = select(Esdartal.aaarticul).where(Esdartal.aaactivo.is_(False))
    stmt = _select_articulo().where(Escartic.carclave.in_(subconsulta))
    result = await session.execute(stmt)
    rows: Sequence[Any] = result.all()
    return rows


async def articulo_costo_por_almacen(
    session: AsyncSession,
    articul: str,
    almacen: str,
) -> tuple[Escartic, str | None, Decimal | None] | None:
    stmt = (
        select(Escartic, Escunime.cumclave)
        .join(Escunime, Escunime.cumclave == Escartic.carunimed)
        .where(Escartic.carclave == articul)
    )
    row = (await session.execute(stmt)).first()
    if row is None:
        return None
    costo_stmt = select(Esdartal.aacostpro).where(
        Esdartal.aaarticul == articul,
        Esdartal.aaalmacen == almacen,
    )
    costo = (await session.execute(costo_stmt)).scalars().first()
    articulo: Escartic = row[0]
    unidad: str | None = row[1]
    return articulo, unidad, costo


async def articulo_almacenes(
    session: AsyncSession,
    carclave: str,
) -> tuple[str, str, Sequence[Esdartal]] | None:
    articulo = (
        await session.execute(
            select(Escartic.carclave, Escartic.cardescri).where(Escartic.carclave == carclave)
        )
    ).first()
    if articulo is None:
        return None
    rows = (
        (
            await session.execute(
                select(Esdartal).where(Esdartal.aaarticul == carclave).order_by(Esdartal.aaalmacen)
            )
        )
        .scalars()
        .all()
    )
    return str(articulo[0]), str(articulo[1]), rows
