"""Rutas de catálogos (lectura) bajo /api/v2."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.errors import not_found_modelo
from app.modules.catalogos.adapters.api.schemas import (
    AlmacenTraspasoOut,
    ClienteListOut,
    ClienteOut,
    ConceptoGastoOut,
    EmpleadoOut,
    FormaPagoFacturaOut,
    GastoListOut,
    GastoOut,
    HaciendaOut,
    ProcesoOut,
    UsoFacturaOut,
)
from app.modules.catalogos.application import queries
from app.modules.usuarios.adapters.api.deps import current_user
from app.shared.cache import CacheCatalogosDep
from app.shared.pagination import PageNumberPagination, normalizar_paginacion

router = APIRouter(prefix="/catalogos", tags=["catalogos"], dependencies=[Depends(current_user)])

SessionDep = Annotated[AsyncSession, Depends(get_session)]

_ERRORES_GET: dict[int | str, dict[str, Any]] = {
    401: {"description": "Credenciales o token inválidos (formato SimpleJWT)"},
    404: {"description": "No encontrado"},
}


def _no_encontrado(tipo: str) -> JSONResponse:
    return JSONResponse({"error": f"{tipo} no encontrado"}, status_code=status.HTTP_404_NOT_FOUND)


def _campo_requerido(campo: str) -> JSONResponse:
    articulo = "una" if campo == "clave" else "un"
    return JSONResponse(
        {"error": f"Debe proporcionar {articulo} {campo}"},
        status_code=status.HTTP_400_BAD_REQUEST,
    )


# ============================================================================
# Clientes
# ============================================================================


@router.get(
    "/clientes",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_clientes(
    request: Request,
    session: SessionDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """ClienteViewSet.list con paginación y búsqueda."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_clientes(session, search=search)
    rows = await queries.listar_clientes(
        session, search=search, ordering=ordering, page=page, page_size=page_size
    )
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    resultados: list[object] = [ClienteListOut.desde(r) for r in rows]
    return paginacion.get_paginated_response(
        total=total,
        results=resultados,
        base_url=str(request.url),
        extra_params={"search": search},
    )


@router.get(
    "/clientes/buscar_rfc",
    response_model=ClienteOut,
    responses=_ERRORES_GET,
)
async def buscar_cliente_por_rfc(
    session: SessionDep,
    rfc: str | None = Query(None),
) -> ClienteOut | JSONResponse:
    """ClienteViewSet.buscar_rfc."""
    if not rfc:
        return _campo_requerido("RFC")
    rfc = rfc.strip().upper()
    row = await queries.buscar_cliente_por_rfc(session, rfc)
    if row is None:
        return _no_encontrado("Cliente")
    return ClienteOut.desde(row)


@router.get(
    "/clientes/{cclrfc}",
    response_model=ClienteOut,
    responses=_ERRORES_GET,
)
async def obtener_cliente(cclrfc: str, session: SessionDep) -> ClienteOut | JSONResponse:
    """ClienteViewSet.retrieve."""
    row = await queries.obtener_cliente(session, cclrfc)
    if row is None:
        raise not_found_modelo("escclien")
    return ClienteOut.desde(row)


# ============================================================================
# Conceptos de Gastos
# ============================================================================


@router.get(
    "/conceptos-gastos",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_conceptos_gasto(
    request: Request,
    session: SessionDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """ConceptoGastoViewSet.list con paginación y búsqueda."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_conceptos_gasto(session, search=search)
    rows = await queries.listar_conceptos_gasto(
        session, search=search, ordering=ordering, page=page, page_size=page_size
    )
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    resultados: list[object] = [ConceptoGastoOut.desde(r) for r in rows]
    return paginacion.get_paginated_response(
        total=total,
        results=resultados,
        base_url=str(request.url),
        extra_params={"search": search},
    )


@router.get(
    "/conceptos-gastos/buscar_clave",
    response_model=ConceptoGastoOut,
    responses=_ERRORES_GET,
)
async def buscar_concepto_gasto_por_clave(
    session: SessionDep,
    clave: str | None = Query(None),
) -> ConceptoGastoOut | JSONResponse:
    """ConceptoGastoViewSet.buscar_clave."""
    if not clave:
        return _campo_requerido("clave")
    clave = clave.strip().upper()
    row = await queries.buscar_concepto_gasto_por_clave(session, clave)
    if row is None:
        return _no_encontrado("Concepto")
    return ConceptoGastoOut.desde(row)


@router.get(
    "/conceptos-gastos/{ccoclave}",
    response_model=ConceptoGastoOut,
    responses=_ERRORES_GET,
)
async def obtener_concepto_gasto(
    ccoclave: str, session: SessionDep
) -> ConceptoGastoOut | JSONResponse:
    """ConceptoGastoViewSet.retrieve."""
    row = await queries.obtener_concepto_gasto(session, ccoclave)
    if row is None:
        raise not_found_modelo("escconce")
    return ConceptoGastoOut.desde(row)


# ============================================================================
# Empleados
# ============================================================================


@router.get(
    "/empleados",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_empleados(
    request: Request,
    session: SessionDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """EmpleadoViewSet.list con paginación y búsqueda."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_empleados(session, search=search)
    rows = await queries.listar_empleados(
        session, search=search, ordering=ordering, page=page, page_size=page_size
    )
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    resultados: list[object] = [EmpleadoOut.desde(r) for r in rows]
    return paginacion.get_paginated_response(
        total=total,
        results=resultados,
        base_url=str(request.url),
        extra_params={"search": search},
    )


@router.get(
    "/empleados/buscar_consecutivo",
    response_model=EmpleadoOut,
    responses=_ERRORES_GET,
)
async def buscar_empleado_por_consecutivo(
    session: SessionDep,
    consecutivo: str | None = Query(None),
) -> EmpleadoOut | JSONResponse:
    """EmpleadoViewSet.buscar_consecutivo."""
    if not consecutivo:
        return _campo_requerido("consecutivo")
    consecutivo = consecutivo.strip().upper()
    row = await queries.buscar_empleado_por_consecutivo(session, consecutivo)
    if row is None:
        return _no_encontrado("Empleado")
    return EmpleadoOut.desde(row)


@router.get(
    "/empleados/{emconsecu}",
    response_model=EmpleadoOut,
    responses=_ERRORES_GET,
)
async def obtener_empleado(emconsecu: str, session: SessionDep) -> EmpleadoOut | JSONResponse:
    """EmpleadoViewSet.retrieve."""
    row = await queries.obtener_empleado(session, emconsecu)
    if row is None:
        raise not_found_modelo("escemple")
    return EmpleadoOut.desde(row)


# ============================================================================
# Claves de Hacienda
# ============================================================================


@router.get(
    "/hacienda-catalogos",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_hacienda(
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """HaciendaViewSet.list con paginación y búsqueda."""
    page, page_size = normalizar_paginacion(page, page_size)

    async def calcular() -> dict[str, Any]:
        total = await queries.contar_hacienda(session, search=search)
        rows = await queries.listar_hacienda(
            session, search=search, ordering=ordering, page=page, page_size=page_size
        )
        paginacion = PageNumberPagination(page=page, page_size=page_size)
        resultados = [HaciendaOut.desde(r).model_dump(mode="json") for r in rows]
        return paginacion.get_paginated_response(
            total=total,
            results=resultados,
            base_url=str(request.url),
            extra_params={"search": search},
        )

    return await cache.obtener_o_calcular(cache.clave("catalogos:hacienda", request), calcular)


@router.get(
    "/hacienda-catalogos/buscar_clave",
    response_model=HaciendaOut,
    responses=_ERRORES_GET,
)
async def buscar_hacienda_por_clave(
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
    clave: str | None = Query(None),
) -> HaciendaOut | JSONResponse:
    """HaciendaViewSet.buscar_clave."""
    if not clave:
        return _campo_requerido("clave")
    clave_normalizada = clave.strip().upper()

    async def calcular() -> dict[str, Any] | None:
        row = await queries.buscar_hacienda_por_clave(session, clave_normalizada)
        if row is None:
            return None
        return HaciendaOut.desde(row).model_dump(mode="json")

    resultado = await cache.obtener_o_calcular(cache.clave("catalogos:hacienda", request), calcular)
    if resultado is None:
        return JSONResponse(
            {"error": "Clave de hacienda no encontrada"}, status_code=status.HTTP_404_NOT_FOUND
        )
    return HaciendaOut.model_validate(resultado)


@router.get(
    "/hacienda-catalogos/{chaclave}",
    response_model=HaciendaOut,
    responses=_ERRORES_GET,
)
async def obtener_hacienda(
    chaclave: str,
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
) -> HaciendaOut | JSONResponse:
    """HaciendaViewSet.retrieve."""

    async def calcular() -> dict[str, Any] | None:
        row = await queries.obtener_hacienda(session, chaclave)
        if row is None:
            return None
        return HaciendaOut.desde(row).model_dump(mode="json")

    resultado = await cache.obtener_o_calcular(cache.clave("catalogos:hacienda", request), calcular)
    if resultado is None:
        raise not_found_modelo("eschacie")
    return HaciendaOut.model_validate(resultado)


# ============================================================================
# Procesos
# ============================================================================


@router.get(
    "/procesos",
    response_model=list[ProcesoOut],
    responses=_ERRORES_GET,
)
async def listar_procesos(
    session: SessionDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
) -> list[ProcesoOut]:
    """ProcesoViewSet.list sin paginación."""
    rows = await queries.listar_procesos(session, search=search, ordering=ordering)
    return [ProcesoOut.desde(r) for r in rows]


@router.get(
    "/procesos/buscar_clave",
    response_model=ProcesoOut,
    responses=_ERRORES_GET,
)
async def buscar_proceso_por_clave(
    session: SessionDep,
    clave: str | None = Query(None),
) -> ProcesoOut | JSONResponse:
    """ProcesoViewSet.buscar_clave."""
    if not clave:
        return _campo_requerido("clave")
    clave = clave.strip().upper()
    row = await queries.buscar_proceso_por_clave(session, clave)
    if row is None:
        return _no_encontrado("Proceso")
    return ProcesoOut.desde(row)


@router.get(
    "/procesos/{cprclave}",
    response_model=ProcesoOut,
    responses=_ERRORES_GET,
)
async def obtener_proceso(cprclave: str, session: SessionDep) -> ProcesoOut | JSONResponse:
    """ProcesoViewSet.retrieve."""
    row = await queries.obtener_proceso(session, cprclave)
    if row is None:
        raise not_found_modelo("escproce")
    return ProcesoOut.desde(row)


# ============================================================================
# Gastos Catálogo
# ============================================================================


@router.get(
    "/gastos-catalogo",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_gastos_catalogo(
    request: Request,
    session: SessionDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """GastoViewSet.list con paginación, búsqueda y orden."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_gastos_catalogo(session, search=search)
    rows = await queries.listar_gastos_catalogo(
        session, search=search, ordering=ordering, page=page, page_size=page_size
    )
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    resultados: list[object] = [GastoListOut.desde(r) for r in rows]
    return paginacion.get_paginated_response(
        total=total,
        results=resultados,
        base_url=str(request.url),
        extra_params={"search": search},
    )


@router.get(
    "/gastos-catalogo/buscar_consecutivo",
    response_model=GastoOut,
    responses=_ERRORES_GET,
)
async def buscar_gasto_catalogo_por_consecutivo(
    session: SessionDep,
    consecutivo: str | None = Query(None),
) -> GastoOut | JSONResponse:
    """GastoViewSet.buscar_consecutivo."""
    if not consecutivo:
        return _campo_requerido("consecutivo")
    consecutivo = consecutivo.strip()
    row = await queries.buscar_gasto_catalogo_por_consecutivo(session, consecutivo)
    if row is None:
        return _no_encontrado("Gasto")
    return GastoOut.desde(row)


@router.get(
    "/gastos-catalogo/{gaconsecu}",
    response_model=GastoOut,
    responses=_ERRORES_GET,
)
async def obtener_gasto_catalogo(gaconsecu: str, session: SessionDep) -> GastoOut | JSONResponse:
    """GastoViewSet.retrieve."""
    row = await queries.obtener_gasto_catalogo(session, gaconsecu)
    if row is None:
        raise not_found_modelo("esdgasto")
    return GastoOut.desde(row)


# ============================================================================
# Almacenes Traspaso
# ============================================================================


@router.get(
    "/almacenes-traspaso",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_almacenes_traspaso(
    request: Request,
    session: SessionDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """AlmacenTraspasoViewSet.list con paginación, búsqueda y orden."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_almacenes_traspaso(session, search=search)
    rows = await queries.listar_almacenes_traspaso(
        session, search=search, ordering=ordering, page=page, page_size=page_size
    )
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    resultados: list[object] = [AlmacenTraspasoOut.desde(r) for r in rows]
    return paginacion.get_paginated_response(
        total=total,
        results=resultados,
        base_url=str(request.url),
        extra_params={"search": search},
    )


@router.get(
    "/almacenes-traspaso/{catclave}",
    response_model=AlmacenTraspasoOut,
    responses=_ERRORES_GET,
)
async def obtener_almacen_traspaso(
    catclave: str, session: SessionDep
) -> AlmacenTraspasoOut | JSONResponse:
    """AlmacenTraspasoViewSet.retrieve."""
    row = await queries.obtener_almacen_traspaso(session, catclave)
    if row is None:
        raise not_found_modelo("escalmtr")
    return AlmacenTraspasoOut.desde(row)


# ============================================================================
# Usos Factura
# ============================================================================


@router.get(
    "/usos-factura",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_usos_factura(
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """UsoFacturaViewSet.list con paginación, búsqueda y orden."""
    page, page_size = normalizar_paginacion(page, page_size)

    async def calcular() -> dict[str, Any]:
        total = await queries.contar_usos_factura(session, search=search)
        rows = await queries.listar_usos_factura(
            session, search=search, ordering=ordering, page=page, page_size=page_size
        )
        paginacion = PageNumberPagination(page=page, page_size=page_size)
        resultados = [UsoFacturaOut.desde(r).model_dump(mode="json") for r in rows]
        return paginacion.get_paginated_response(
            total=total,
            results=resultados,
            base_url=str(request.url),
            extra_params={"search": search},
        )

    return await cache.obtener_o_calcular(cache.clave("catalogos:usos-factura", request), calcular)


@router.get(
    "/usos-factura/{cusclave}",
    response_model=UsoFacturaOut,
    responses=_ERRORES_GET,
)
async def obtener_uso_factura(
    cusclave: str,
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
) -> UsoFacturaOut | JSONResponse:
    """UsoFacturaViewSet.retrieve."""

    async def calcular() -> dict[str, Any] | None:
        row = await queries.obtener_uso_factura(session, cusclave)
        if row is None:
            return None
        return UsoFacturaOut.desde(row).model_dump(mode="json")

    resultado = await cache.obtener_o_calcular(
        cache.clave("catalogos:usos-factura", request), calcular
    )
    if resultado is None:
        raise not_found_modelo("escuso")
    return UsoFacturaOut.model_validate(resultado)


# ============================================================================
# Formas Pago Factura
# ============================================================================


@router.get(
    "/formas-pago-factura",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_formas_pago_factura(
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """FormaPagoFacturaViewSet.list con paginación, búsqueda y orden."""
    page, page_size = normalizar_paginacion(page, page_size)

    async def calcular() -> dict[str, Any]:
        total = await queries.contar_formas_pago_factura(session, search=search)
        rows = await queries.listar_formas_pago_factura(
            session, search=search, ordering=ordering, page=page, page_size=page_size
        )
        paginacion = PageNumberPagination(page=page, page_size=page_size)
        resultados = [FormaPagoFacturaOut.desde(r).model_dump(mode="json") for r in rows]
        return paginacion.get_paginated_response(
            total=total,
            results=resultados,
            base_url=str(request.url),
            extra_params={"search": search},
        )

    return await cache.obtener_o_calcular(
        cache.clave("catalogos:formas-pago-factura", request), calcular
    )


@router.get(
    "/formas-pago-factura/{cfpclave}",
    response_model=FormaPagoFacturaOut,
    responses=_ERRORES_GET,
)
async def obtener_forma_pago_factura(
    cfpclave: str,
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
) -> FormaPagoFacturaOut | JSONResponse:
    """FormaPagoFacturaViewSet.retrieve."""

    async def calcular() -> dict[str, Any] | None:
        row = await queries.obtener_forma_pago_factura(session, cfpclave)
        if row is None:
            return None
        return FormaPagoFacturaOut.desde(row).model_dump(mode="json")

    resultado = await cache.obtener_o_calcular(
        cache.clave("catalogos:formas-pago-factura", request), calcular
    )
    if resultado is None:
        raise not_found_modelo("escforpa")
    return FormaPagoFacturaOut.model_validate(resultado)
