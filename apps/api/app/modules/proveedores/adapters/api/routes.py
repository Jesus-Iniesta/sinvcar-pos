"""Rutas de proveedores (lectura) bajo /api/v2/proveedores."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.errors import not_found_modelo
from app.modules.proveedores.adapters.api.schemas import ProveedorListOut, ProveedorOut
from app.modules.proveedores.application import queries
from app.modules.usuarios.adapters.api.deps import current_user
from app.shared.pagination import PageNumberPagination, normalizar_paginacion

router = APIRouter(
    prefix="/proveedores", tags=["proveedores"], dependencies=[Depends(current_user)]
)

SessionDep = Annotated[AsyncSession, Depends(get_session)]

_ERRORES_GET: dict[int | str, dict[str, Any]] = {
    401: {"description": "Credenciales o token inválidos (formato SimpleJWT)"},
    404: {"description": "No encontrado"},
}


def _proveedor_no_encontrado() -> JSONResponse:
    return JSONResponse({"error": "Proveedor no encontrado"}, status_code=status.HTTP_404_NOT_FOUND)


def _error_rfc_requerido() -> JSONResponse:
    return JSONResponse(
        {"error": "Debe proporcionar un RFC"}, status_code=status.HTTP_400_BAD_REQUEST
    )


@router.get(
    "/",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_proveedores(
    request: Request,
    session: SessionDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """ProveedorViewSet.list con paginación, búsqueda y orden."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_proveedores(session, search=search)
    rows = await queries.listar_proveedores(
        session, search=search, ordering=ordering, page=page, page_size=page_size
    )
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    resultados: list[object] = [ProveedorListOut.desde(r) for r in rows]
    return paginacion.get_paginated_response(
        total=total,
        results=resultados,
        base_url=str(request.url),
        extra_params={"search": search},
    )


@router.get(
    "/buscar_rfc",
    response_model=ProveedorOut,
    responses=_ERRORES_GET,
)
async def buscar_proveedor_por_rfc(
    session: SessionDep,
    rfc: str | None = Query(None),
) -> ProveedorOut | JSONResponse:
    """ProveedorViewSet.buscar_rfc (`GET /api/proveedores/buscar_rfc?rfc=...`)."""
    if not rfc:
        return _error_rfc_requerido()
    rfc = rfc.strip().upper()
    row = await queries.buscar_proveedor_por_rfc(session, rfc)
    if row is None:
        return _proveedor_no_encontrado()
    return ProveedorOut.desde(row)


@router.get(
    "/{cprclave}",
    response_model=ProveedorOut,
    responses=_ERRORES_GET,
)
async def obtener_proveedor(cprclave: str, session: SessionDep) -> ProveedorOut | JSONResponse:
    """ProveedorViewSet.retrieve."""
    row = await queries.obtener_proveedor(session, cprclave)
    if row is None:
        raise not_found_modelo("escprove")
    return ProveedorOut.desde(row)
