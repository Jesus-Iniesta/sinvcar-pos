"""Consultas de catálogos simples del módulo de inventario."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.catalogos.application import queries as catalogos_queries
from app.modules.inventario.adapters.db.models import Escmarca, Escunime, Estparam
from app.shared.filtros import aplicar_busqueda_drf, aplicar_ordenamiento_drf

# ============================================================================
# Marcas (escmarca)
# ============================================================================


async def listar_marcas(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
) -> Sequence[Any]:
    stmt = select(Escmarca)
    stmt = aplicar_busqueda_drf(stmt, [Escmarca.cmadescri], search)
    stmt = aplicar_ordenamiento_drf(
        stmt, {"cmadescri": Escmarca.cmadescri}, ordering, ["cmadescri"]
    )
    result = await session.execute(stmt)
    return result.scalars().all()


async def obtener_marca(session: AsyncSession, cmaclave: str) -> Any:
    stmt = select(Escmarca).where(Escmarca.cmaclave == cmaclave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Unidades de medida (escunime)
# ============================================================================


async def listar_unidades_medida(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escunime)
    stmt = aplicar_busqueda_drf(stmt, [Escunime.cumdescri], search)
    stmt = aplicar_ordenamiento_drf(
        stmt, {"cumdescri": Escunime.cumdescri}, ordering, ["cumdescri"]
    )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_unidades_medida(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escunime)
    stmt = aplicar_busqueda_drf(stmt, [Escunime.cumdescri], search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_unidad_medida(session: AsyncSession, cumclave: str) -> Any:
    stmt = select(Escunime).where(Escunime.cumclave == cumclave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Hacienda (eschacie, mapeada en el módulo de catálogos)
# ============================================================================


def _orden_hacienda(ordering: str | None) -> str | None:
    """En InventarioViewSet solo `chaclave` es un campo de orden válido."""
    if not ordering:
        return None
    validos = [
        campo.strip() for campo in ordering.split(",") if campo.strip().lstrip("-") == "chaclave"
    ]
    return ",".join(validos) if validos else None


async def listar_hacienda(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    return await catalogos_queries.listar_hacienda(
        session,
        search=search,
        ordering=_orden_hacienda(ordering),
        page=page,
        page_size=page_size,
    )


async def contar_hacienda(session: AsyncSession, *, search: str | None = None) -> int:
    return await catalogos_queries.contar_hacienda(session, search=search)


async def obtener_hacienda(session: AsyncSession, chaclave: str) -> Any:
    return await catalogos_queries.obtener_hacienda(session, chaclave)


# ============================================================================
# Parámetros del sistema (estparam)
# ============================================================================

_COLUMNAS_ORDEN_PARAMETROS = {
    "id": Estparam.id,
    "paiva": Estparam.paiva,
    "paalmacen": Estparam.paalmacen,
    "papuntven": Estparam.papuntven,
    "parfc": Estparam.parfc,
    "panombre": Estparam.panombre,
    "parazosoc": Estparam.parazosoc,
    "padirecci": Estparam.padirecci,
    "paimagen": Estparam.paimagen,
    "paticket": Estparam.paticket,
    "patiqudes": Estparam.patiqudes,
    "pafechcor": Estparam.pafechcor,
    "pamontini": Estparam.pamontini,
    "pausb": Estparam.pausb,
    "pafactura": Estparam.pafactura,
    "patamatiq": Estparam.patamatiq,
    "paservcli": Estparam.paservcli,
    "pafesvear": Estparam.pafesvear,
    "patiqupie": Estparam.patiqupie,
    "papaswfac": Estparam.papaswfac,
    "pafechape": Estparam.pafechape,
    "pafechinv": Estparam.pafechinv,
}


async def listar_parametros(
    session: AsyncSession,
    *,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Estparam)
    stmt = aplicar_ordenamiento_drf(stmt, _COLUMNAS_ORDEN_PARAMETROS, ordering)
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_parametros(session: AsyncSession) -> int:
    result = await session.execute(select(func.count()).select_from(Estparam))
    return result.scalar() or 0


async def obtener_parametro(session: AsyncSession, id_: int) -> Any:
    stmt = select(Estparam).where(Estparam.id == id_)
    result = await session.execute(stmt)
    return result.scalars().first()
