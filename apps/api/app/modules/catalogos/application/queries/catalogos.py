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


async def listar_clientes(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escclien).order_by(Escclien.cclnombre)
    if search:
        stmt = stmt.where(
            Escclien.cclnombre.ilike(f"%{search}%")
            | Escclien.cclrfc.ilike(f"%{search}%")
            | Escclien.cclemail.ilike(f"%{search}%")
        )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_clientes(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escclien)
    if search:
        stmt = stmt.where(
            Escclien.cclnombre.ilike(f"%{search}%")
            | Escclien.cclrfc.ilike(f"%{search}%")
            | Escclien.cclemail.ilike(f"%{search}%")
        )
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


async def listar_conceptos_gasto(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escconce).order_by(Escconce.ccoclave)
    if search:
        stmt = stmt.where(
            Escconce.ccodescri.ilike(f"%{search}%") | Escconce.ccoclave.ilike(f"%{search}%")
        )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_conceptos_gasto(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escconce)
    if search:
        stmt = stmt.where(
            Escconce.ccodescri.ilike(f"%{search}%") | Escconce.ccoclave.ilike(f"%{search}%")
        )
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


async def listar_empleados(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escemple).order_by(Escemple.emconsecu)
    if search:
        stmt = stmt.where(
            Escemple.emnombre.ilike(f"%{search}%")
            | Escemple.emconsecu.ilike(f"%{search}%")
            | Escemple.empuesto.ilike(f"%{search}%")
            | Escemple.ememail.ilike(f"%{search}%")
        )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_empleados(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escemple)
    if search:
        stmt = stmt.where(
            Escemple.emnombre.ilike(f"%{search}%")
            | Escemple.emconsecu.ilike(f"%{search}%")
            | Escemple.empuesto.ilike(f"%{search}%")
            | Escemple.ememail.ilike(f"%{search}%")
        )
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


async def listar_hacienda(
    session: AsyncSession,
    *,
    search: str | None = None,
    ordering: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Eschacie)
    stmt = aplicar_busqueda_drf(stmt, [Eschacie.chadescri, Eschacie.chaclave], search)
    stmt = aplicar_ordenamiento_drf(
        stmt,
        {"chaclave": Eschacie.chaclave, "chadescri": Eschacie.chadescri},
        ordering,
        ["chaclave"],
    )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_hacienda(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Eschacie)
    stmt = aplicar_busqueda_drf(stmt, [Eschacie.chadescri, Eschacie.chaclave], search)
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


async def listar_procesos(
    session: AsyncSession,
    *,
    search: str | None = None,
) -> Sequence[Any]:
    stmt = select(Escproce).order_by(Escproce.cprclave)
    if search:
        stmt = stmt.where(
            Escproce.cprdescri.ilike(f"%{search}%") | Escproce.cprclave.ilike(f"%{search}%")
        )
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


async def listar_gastos_catalogo(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Esdgasto).order_by(Esdgasto.gaconsecu.desc())
    if search:
        stmt = stmt.where(
            Esdgasto.gaconsecu.ilike(f"%{search}%")
            | Esdgasto.gadescrip.ilike(f"%{search}%")
            | Esdgasto.gaconcept.ilike(f"%{search}%")
        )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_gastos_catalogo(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Esdgasto)
    if search:
        stmt = stmt.where(
            Esdgasto.gaconsecu.ilike(f"%{search}%")
            | Esdgasto.gadescrip.ilike(f"%{search}%")
            | Esdgasto.gaconcept.ilike(f"%{search}%")
        )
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


async def listar_almacenes_traspaso(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escalmtr).order_by(Escalmtr.catclave)
    if search:
        stmt = stmt.where(
            Escalmtr.catdescri.ilike(f"%{search}%") | Escalmtr.catclave.ilike(f"%{search}%")
        )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_almacenes_traspaso(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escalmtr)
    if search:
        stmt = stmt.where(
            Escalmtr.catdescri.ilike(f"%{search}%") | Escalmtr.catclave.ilike(f"%{search}%")
        )
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_almacen_traspaso(session: AsyncSession, catclave: str) -> Any:
    stmt = select(Escalmtr).where(Escalmtr.catclave == catclave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Usos Factura (escuso)
# ============================================================================


async def listar_usos_factura(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escuso).order_by(Escuso.cusclave)
    if search:
        stmt = stmt.where(
            Escuso.cusdescri.ilike(f"%{search}%") | Escuso.cusclave.ilike(f"%{search}%")
        )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_usos_factura(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escuso)
    if search:
        stmt = stmt.where(
            Escuso.cusdescri.ilike(f"%{search}%") | Escuso.cusclave.ilike(f"%{search}%")
        )
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_uso_factura(session: AsyncSession, cusclave: str) -> Any:
    stmt = select(Escuso).where(Escuso.cusclave == cusclave)
    result = await session.execute(stmt)
    return result.scalars().first()


# ============================================================================
# Formas Pago Factura (escforpa)
# ============================================================================


async def listar_formas_pago_factura(
    session: AsyncSession,
    *,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> Sequence[Any]:
    stmt = select(Escforpa).order_by(Escforpa.cfpclave)
    if search:
        stmt = stmt.where(
            Escforpa.cfpdescri.ilike(f"%{search}%") | Escforpa.cfpclave.ilike(f"%{search}%")
        )
    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)
    result = await session.execute(stmt)
    return result.scalars().all()


async def contar_formas_pago_factura(session: AsyncSession, *, search: str | None = None) -> int:
    stmt = select(func.count()).select_from(Escforpa)
    if search:
        stmt = stmt.where(
            Escforpa.cfpdescri.ilike(f"%{search}%") | Escforpa.cfpclave.ilike(f"%{search}%")
        )
    result = await session.execute(stmt)
    return result.scalar() or 0


async def obtener_forma_pago_factura(session: AsyncSession, cfpclave: str) -> Any:
    stmt = select(Escforpa).where(Escforpa.cfpclave == cfpclave)
    result = await session.execute(stmt)
    return result.scalars().first()
