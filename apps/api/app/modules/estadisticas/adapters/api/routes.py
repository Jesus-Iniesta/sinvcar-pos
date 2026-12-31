"""Rutas de estadísticas de ventas (lectura) bajo /api/v2."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.errors import not_found, not_found_modelo
from app.modules.estadisticas.adapters.api.schemas import (
    DetalleEstadisticaOut,
    EstadisticaListOut,
    EstadisticaOut,
)
from app.modules.estadisticas.application import queries
from app.modules.usuarios.adapters.api.deps import current_user
from app.shared.pagination import PageNumberPagination, normalizar_paginacion

router = APIRouter(
    tags=["estadisticas"],
    dependencies=[Depends(current_user)],
)

SessionDep = Annotated[AsyncSession, Depends(get_session)]

_ERRORES_GET: dict[int | str, dict[str, Any]] = {
    400: {"description": "Solicitud inválida"},
    401: {"description": "Credenciales o token inválidos (formato SimpleJWT)"},
    404: {"description": "No encontrado"},
}


def _bool_null(valor: str | None) -> bool | None:
    if valor in ("True", "true", "1"):
        return True
    if valor in ("False", "false", "0"):
        return False
    return None


def _paginar(
    request: Request,
    total: int,
    resultados: list[object],
    page: int,
    page_size: int,
) -> dict[str, Any]:
    page, page_size = normalizar_paginacion(page, page_size)
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    return paginacion.get_paginated_response(
        total=total,
        results=resultados,
        base_url=str(request.url),
    )


# ============================================================================
# Detalles de estadística (esdevear)
# ============================================================================


@router.get(
    "/estadisticas/detalles",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_detalles_estadistica(
    request: Request,
    session: SessionDep,
    eaconsest: str | None = Query(None),
    eaarticul: str | None = Query(None),
    eadescri: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """EsdVeearViewSet.list con filtros y orden."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_detalles_estadistica(
        session,
        eaconsest=eaconsest,
        eaarticul=eaarticul,
        eadescri=eadescri,
    )
    rows = await queries.listar_detalles_estadistica(
        session,
        eaconsest=eaconsest,
        eaarticul=eaarticul,
        eadescri=eadescri,
        ordering=ordering,
        page=page,
        page_size=page_size,
    )
    return _paginar(
        request,
        total,
        [DetalleEstadisticaOut.desde(r) for r in rows],
        page,
        page_size,
    )


@router.get(
    "/estadisticas/detalles/{pk}",
    response_model=DetalleEstadisticaOut,
    responses=_ERRORES_GET,
)
async def obtener_detalle_estadistica(pk: str, session: SessionDep) -> DetalleEstadisticaOut:
    """EsdVeearViewSet.retrieve con PK compuesta `eaconsest,eadescri,eaarticul`."""
    partes = [parte.strip() for parte in pk.split(",")]
    if len(partes) != 3 or not all(partes):
        raise not_found()
    row = await queries.obtener_detalle_estadistica(
        session,
        partes[0],
        partes[1],
        partes[2],
    )
    if row is None:
        raise not_found()
    return DetalleEstadisticaOut.desde(row)


# ============================================================================
# Estadísticas (estestve)
# ============================================================================


@router.get(
    "/estadisticas",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_estadisticas(
    request: Request,
    session: SessionDep,
    evestado: str | None = Query(None),
    evtipoest: str | None = Query(None),
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """EstEstveViewSet.list con filtros, búsqueda y orden."""
    page, page_size = normalizar_paginacion(page, page_size)
    estado = _bool_null(evestado)
    total = await queries.contar_estadisticas(
        session,
        evestado=estado,
        evtipoest=evtipoest,
        search=search,
    )
    rows = await queries.listar_estadisticas(
        session,
        evestado=estado,
        evtipoest=evtipoest,
        search=search,
        ordering=ordering,
        page=page,
        page_size=page_size,
    )
    return _paginar(
        request,
        total,
        [EstadisticaListOut.desde(r) for r in rows],
        page,
        page_size,
    )


@router.get(
    "/estadisticas/{evconsecu}",
    response_model=EstadisticaOut,
    responses=_ERRORES_GET,
)
async def obtener_estadistica(evconsecu: str, session: SessionDep) -> EstadisticaOut:
    """EstEstveViewSet.retrieve."""
    row = await queries.obtener_estadistica(session, evconsecu)
    if row is None:
        raise not_found_modelo("EstEstve")
    return EstadisticaOut.desde(row)
