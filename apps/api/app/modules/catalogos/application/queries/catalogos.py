"""Consultas de lectura para el módulo de catálogos."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.catalogos.adapters.db.models import (
    Escalmtr,
    Escclien,
    Escconce,
    Escemple,
    Escforpa,
    Eschacie,
    Escproce,
    Escuso,
    Esdgasto,
)
from app.shared.filtros import aplicar_busqueda_drf, aplicar_ordenamiento_drf

# ============================================================================
# Clientes (escclien)
# ============================================================================

_BUSQUEDA_CLIENTES = [Escclien.cclnombre, Escclien.cclrfc, Escclien.cclemail]
_ORDEN_CLIENTES = {"cclnombre": Escclien.cclnombre, "cclrfc": Escclien.cclrfc}


async def listar_clientes(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escclien)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_CLIENTES, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_CLIENTES, ordering, ["cclnombre"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_clientes(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escclien)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_CLIENTES, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_cliente(session: AsyncSession, cclrfc: str) -> Any:
    stmt = select(Escclien).where(Escclien.cclrfc == cclrfc)
    result = await session.execute(stmt)
    return result.scalars().first()


async def buscar_cliente_por_rfc(session: AsyncSession, rfc: str) -> Any:
    stmt = select(Escclien).where(Escclien.cclrfc == rfc)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Conceptos de Gastos (escconce)
# ============================================================================

_BUSQUEDA_CONCEPTOS = [Escconce.ccodescri, Escconce.ccoclave]
_ORDEN_CONCEPTOS = {"ccoclave": Escconce.ccoclave, "ccodescri": Escconce.ccodescri}


async def listar_conceptos_gasto(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escconce)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_CONCEPTOS, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_CONCEPTOS, ordering, ["ccoclave"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_conceptos_gasto(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escconce)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_CONCEPTOS, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_concepto_gasto(session: AsyncSession, ccoclave: str) -> Any:
    stmt = select(Escconce).where(Escconce.ccoclave == ccoclave)
    result = await session.execute(stmt)
    return result.scalars().first()


async def buscar_concepto_gasto_por_clave(session: AsyncSession, clave: str) -> Any:
    stmt = select(Escconce).where(Escconce.ccoclave == clave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Empleados (escemple)
# ============================================================================

_BUSQUEDA_EMPLEADOS = [
    Escemple.emnombre,
    Escemple.emconsecu,
    Escemple.empuesto,
    Escemple.ememail,
]
_ORDEN_EMPLEADOS = {
    "emconsecu": Escemple.emconsecu,
    "emnombre": Escemple.emnombre,
    "emfeching": Escemple.emfeching,
}


async def listar_empleados(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escemple)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_EMPLEADOS, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_EMPLEADOS, ordering, ["emconsecu"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_empleados(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escemple)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_EMPLEADOS, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_empleado(session: AsyncSession, emconsecu: str) -> Any:
    stmt = select(Escemple).where(Escemple.emconsecu == emconsecu)
    result = await session.execute(stmt)
    return result.scalars().first()


async def buscar_empleado_por_consecutivo(session: AsyncSession, consecutivo: str) -> Any:
    stmt = select(Escemple).where(Escemple.emconsecu == consecutivo)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Claves de Hacienda (eschacie)
# ============================================================================

_BUSQUEDA_HACIENDA = [Eschacie.chadescri, Eschacie.chaclave]
_ORDEN_HACIENDA = {"chaclave": Eschacie.chaclave, "chadescri": Eschacie.chadescri}


async def listar_hacienda(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Eschacie)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_HACIENDA, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_HACIENDA, ordering, ["chaclave"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_hacienda(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Eschacie)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_HACIENDA, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_hacienda(session: AsyncSession, chaclave: str) -> Any:
    stmt = select(Eschacie).where(Eschacie.chaclave == chaclave)
    result = await session.execute(stmt)
    return result.scalars().first()


async def buscar_hacienda_por_clave(session: AsyncSession, clave: str) -> Any:
    stmt = select(Eschacie).where(Eschacie.chaclave == clave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Procesos (escproce)
# ============================================================================

_BUSQUEDA_PROCESOS = [Escproce.cprdescri, Escproce.cprclave]
_ORDEN_PROCESOS = {"cprclave": Escproce.cprclave, "cprdescri": Escproce.cprdescri}


async def listar_procesos(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
) -> Sequence[Any]:
    stmt = select(Escproce)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_PROCESOS, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_PROCESOS, ordering, ["cprclave"])
    result = await session.execute(stmt)
    return result.scalars().all()


async def obtener_proceso(session: AsyncSession, cprclave: str) -> Any:
    stmt = select(Escproce).where(Escproce.cprclave == cprclave)
    result = await session.execute(stmt)
    return result.scalars().first()


async def buscar_proceso_por_clave(session: AsyncSession, clave: str) -> Any:
    stmt = select(Escproce).where(Escproce.cprclave == clave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Gastos Catálogo (esdgasto)
# ============================================================================

_BUSQUEDA_GASTOS = [
    Esdgasto.gaconsecu,
    Esdgasto.gaconcept,
    Esdgasto.gadescrip,
    Esdgasto.ganumeche,
    Esdgasto.gafolio,
]
_ORDEN_GASTOS = {
    "gaconsecu": Esdgasto.gaconsecu,
    "gafecha": Esdgasto.gafecha,
    "gadescrip": Esdgasto.gadescrip,
}


async def listar_gastos_catalogo(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Esdgasto)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_GASTOS, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_GASTOS, ordering, ["-gaconsecu"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_gastos_catalogo(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Esdgasto)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_GASTOS, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_gasto_catalogo(session: AsyncSession, gaconsecu: str) -> Any:
    stmt = select(Esdgasto).where(Esdgasto.gaconsecu == gaconsecu)
    result = await session.execute(stmt)
    return result.scalars().first()


async def buscar_gasto_catalogo_por_consecutivo(session: AsyncSession, consecutivo: str) -> Any:
    stmt = select(Esdgasto).where(Esdgasto.gaconsecu == consecutivo)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Almacenes Traspaso (escalmtr)
# ============================================================================

_BUSQUEDA_ALMACENES = [Escalmtr.catclave, Escalmtr.catdescri]
_ORDEN_ALMACENES = {"catclave": Escalmtr.catclave, "catdescri": Escalmtr.catdescri}


async def listar_almacenes_traspaso(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escalmtr)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_ALMACENES, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_ALMACENES, ordering, ["catclave"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_almacenes_traspaso(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escalmtr)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_ALMACENES, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_almacen_traspaso(session: AsyncSession, catclave: str) -> Any:
    stmt = select(Escalmtr).where(Escalmtr.catclave == catclave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Usos Factura (escuso)
# ============================================================================

_BUSQUEDA_USOS = [Escuso.cusclave, Escuso.cusdescri]
_ORDEN_USOS = {"cusclave": Escuso.cusclave, "cusdescri": Escuso.cusdescri}


async def listar_usos_factura(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escuso)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_USOS, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_USOS, ordering, ["cusclave"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_usos_factura(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escuso)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_USOS, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_uso_factura(session: AsyncSession, cusclave: str) -> Any:
    stmt = select(Escuso).where(Escuso.cusclave == cusclave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Formas Pago Factura (escforpa)
# ============================================================================

_BUSQUEDA_FORMAS = [Escforpa.cfpclave, Escforpa.cfpdescri]
_ORDEN_FORMAS = {"cfpclave": Escforpa.cfpclave, "cfpdescri": Escforpa.cfpdescri}


async def listar_formas_pago_factura(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escforpa)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_FORMAS, search)
    stmt = aplicar_ordenamiento_drf(stmt, _ORDEN_FORMAS, ordering, ["cfpclave"])
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_formas_pago_factura(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escforpa)
    stmt = aplicar_busqueda_drf(stmt, _BUSQUEDA_FORMAS, search)
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_forma_pago_factura(session: AsyncSession, cfpclave: str) -> Any:
    stmt = select(Escforpa).where(Escforpa.cfpclave == cfpclave)
    result = await session.execute(stmt)
    return result.scalars().first()
