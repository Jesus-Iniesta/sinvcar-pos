"""Consultas de lectura para artículos por almacén (esdartal)."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.inventario.adapters.db.models import Escartic, Escmarca, Escunime, Esdartal


async def listar_articulos_almacen(
    session: AsyncSession,
    *,
    aaarticul: str | None = None,
    aaalmacen: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Esdartal)
    if aaarticul:
        stmt = stmt.where(Esdartal.aaarticul == aaarticul)
    if aaalmacen:
        stmt = stmt.where(Esdartal.aaalmacen == aaalmacen)
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_articulos_almacen(
    session: AsyncSession,
    *,
    aaarticul: str | None = None,
    aaalmacen: str | None = None,
) -> int:
    stmt = select(func.count()).select_from(Esdartal)
    if aaarticul:
        stmt = stmt.where(Esdartal.aaarticul == aaarticul)
    if aaalmacen:
        stmt = stmt.where(Esdartal.aaalmacen == aaalmacen)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_articulo_almacen(session: AsyncSession, id_: int) -> Any:
    stmt = select(Esdartal).where(Esdartal.id == id_)
    result = await session.execute(stmt)
    return result.scalars().first()


async def inventario_por_almacen(session: AsyncSession, almacen: str) -> Sequence[Any]:
    stmt = select(Esdartal.aaarticul, Esdartal.aainventa).where(
        Esdartal.aaalmacen == almacen,
        Esdartal.aaactivo.is_(True),
    )
    result = await session.execute(stmt)
    return result.all()


async def catalogo_por_almacen(session: AsyncSession, almacen: str) -> Sequence[Any]:
    stmt = (
        select(
            Esdartal.aaarticul,
            Escartic.cardescri,
            Escunime.cumdescri,
            Esdartal.aainventa,
        )
        .join(Escartic, Escartic.carclave == Esdartal.aaarticul)
        .join(Escunime, Escunime.cumclave == Escartic.carunimed)
        .where(
            Esdartal.aaalmacen == almacen,
            Esdartal.aaactivo.is_(True),
            Escartic.cardescri.is_not(None),
            Escartic.cardescri != "",
        )
        .order_by(Escartic.cardescri)
    )
    result = await session.execute(stmt)
    return result.all()


async def producto_e_inventario(
    session: AsyncSession,
    clave: str,
) -> tuple[Any, Sequence[Any]] | None:
    producto = (
        await session.execute(
            select(
                Escartic.carclave,
                Escartic.cardescri,
                Escmarca.cmadescri,
                Escunime.cumdescri,
            )
            .outerjoin(Escmarca, Escmarca.cmaclave == Escartic.carmarca)
            .outerjoin(Escunime, Escunime.cumclave == Escartic.carunimed)
            .where(Escartic.carclave == clave)
        )
    ).first()
    if producto is None:
        return None
    registros = (
        (
            await session.execute(
                select(Esdartal).where(Esdartal.aaarticul == clave).order_by(Esdartal.aaalmacen)
            )
        )
        .scalars()
        .all()
    )
    return producto, registros
