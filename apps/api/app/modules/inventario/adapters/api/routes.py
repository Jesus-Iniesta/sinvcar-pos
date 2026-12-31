"""Rutas de inventario (lectura) bajo /api/v2."""

import json
from collections.abc import Sequence
from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.errors import not_found, not_found_modelo
from app.modules.inventario.adapters.api.schemas import (
    ArticuloAlmacenDetailOut,
    ArticuloAlmacenOut,
    ArticuloListOut,
    ArticuloOut,
    EscalaPreciosOut,
    FisicoDetalleOut,
    FisicoListOut,
    FisicoOut,
    HaciendaOut,
    MarcaOut,
    ParametrosOut,
    UnidadMedidaOut,
)
from app.modules.inventario.application import queries
from app.modules.usuarios.adapters.api.deps import current_user
from app.shared.cache import CacheCatalogosDep
from app.shared.formatos import fecha_drf
from app.shared.pagination import PageNumberPagination, normalizar_paginacion

router = APIRouter(
    prefix="/inventario",
    tags=["inventario"],
    dependencies=[Depends(current_user)],
)

SessionDep = Annotated[AsyncSession, Depends(get_session)]

_ERRORES_GET: dict[int | str, dict[str, Any]] = {
    400: {"description": "Solicitud inválida"},
    401: {"description": "Credenciales o token inválidos (formato SimpleJWT)"},
    404: {"description": "No encontrado"},
}


def _error(status_code: int, body: dict[str, Any]) -> JSONResponse:
    return JSONResponse(body, status_code=status_code)


def _bool_null(valor: str | None) -> bool | None:
    """Convierte un filtro booleano como el NullBooleanField de django-filter."""
    if valor in ("True", "true", "1"):
        return True
    if valor in ("False", "false", "0"):
        return False
    return None


def _paginar(
    request: Request,
    total: int,
    resultados: Sequence[object],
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


def _float_o_none(valor: Any) -> float | None:
    return float(valor) if valor is not None else None


# ============================================================================
# Marcas
# ============================================================================


@router.get("/marcas", response_model=list[MarcaOut], responses=_ERRORES_GET)
async def listar_marcas(
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
) -> list[MarcaOut]:
    """MarcaViewSet.list sin paginación."""

    async def calcular() -> list[dict[str, Any]]:
        rows = await queries.listar_marcas(session, search=search, ordering=ordering)
        return [MarcaOut.desde(r).model_dump(mode="json") for r in rows]

    resultado = await cache.obtener_o_calcular(cache.clave("inventario:marcas", request), calcular)
    return [MarcaOut.model_validate(item) for item in resultado]


@router.get("/marcas/{cmaclave}", response_model=MarcaOut, responses=_ERRORES_GET)
async def obtener_marca(
    cmaclave: str,
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
) -> MarcaOut:
    """MarcaViewSet.retrieve."""

    async def calcular() -> dict[str, Any] | None:
        row = await queries.obtener_marca(session, cmaclave)
        if row is None:
            return None
        return MarcaOut.desde(row).model_dump(mode="json")

    resultado = await cache.obtener_o_calcular(cache.clave("inventario:marcas", request), calcular)
    if resultado is None:
        raise not_found_modelo("escmarca")
    return MarcaOut.model_validate(resultado)


# ============================================================================
# Unidades de medida
# ============================================================================


@router.get("/unidades-medida", response_model=dict[str, Any], responses=_ERRORES_GET)
async def listar_unidades_medida(
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """UnidadMedidaViewSet.list con paginación, búsqueda y orden."""
    page, page_size = normalizar_paginacion(page, page_size)

    async def calcular() -> dict[str, Any]:
        total = await queries.contar_unidades_medida(session, search=search)
        rows = await queries.listar_unidades_medida(
            session, search=search, ordering=ordering, page=page, page_size=page_size
        )
        resultados = [UnidadMedidaOut.desde(r).model_dump(mode="json") for r in rows]
        return _paginar(request, total, resultados, page, page_size)

    return await cache.obtener_o_calcular(
        cache.clave("inventario:unidades-medida", request), calcular
    )


@router.get("/unidades-medida/{cumclave}", response_model=UnidadMedidaOut, responses=_ERRORES_GET)
async def obtener_unidad_medida(
    cumclave: str,
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
) -> UnidadMedidaOut:
    """UnidadMedidaViewSet.retrieve."""

    async def calcular() -> dict[str, Any] | None:
        row = await queries.obtener_unidad_medida(session, cumclave)
        if row is None:
            return None
        return UnidadMedidaOut.desde(row).model_dump(mode="json")

    resultado = await cache.obtener_o_calcular(
        cache.clave("inventario:unidades-medida", request), calcular
    )
    if resultado is None:
        raise not_found_modelo("escunime")
    return UnidadMedidaOut.model_validate(resultado)


# ============================================================================
# Hacienda
# ============================================================================


@router.get("/hacienda", response_model=dict[str, Any], responses=_ERRORES_GET)
async def listar_hacienda(
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """HaciendaViewSet.list de inventario."""
    page, page_size = normalizar_paginacion(page, page_size)

    async def calcular() -> dict[str, Any]:
        total = await queries.contar_hacienda(session, search=search)
        rows = await queries.listar_hacienda(
            session, search=search, ordering=ordering, page=page, page_size=page_size
        )
        resultados = [HaciendaOut.desde(r).model_dump(mode="json") for r in rows]
        return _paginar(request, total, resultados, page, page_size)

    return await cache.obtener_o_calcular(cache.clave("inventario:hacienda", request), calcular)


@router.get("/hacienda/{chaclave}", response_model=HaciendaOut, responses=_ERRORES_GET)
async def obtener_hacienda(
    chaclave: str,
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
) -> HaciendaOut:
    """HaciendaViewSet.retrieve de inventario."""

    async def calcular() -> dict[str, Any] | None:
        row = await queries.obtener_hacienda(session, chaclave)
        if row is None:
            return None
        return HaciendaOut.desde(row).model_dump(mode="json")

    resultado = await cache.obtener_o_calcular(
        cache.clave("inventario:hacienda", request), calcular
    )
    if resultado is None:
        raise not_found_modelo("eschacie")
    return HaciendaOut.model_validate(resultado)


# ============================================================================
# Artículos
# ============================================================================


@router.get("/articulos", response_model=dict[str, Any], responses=_ERRORES_GET)
async def listar_articulos(
    request: Request,
    session: SessionDep,
    search: str | None = Query(None),
    carmarca: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """ArticuloViewSet.list con paginación, búsqueda, filtro y orden."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_articulos(session, search=search, carmarca=carmarca)
    rows = await queries.listar_articulos(
        session,
        search=search,
        carmarca=carmarca,
        ordering=ordering,
        page=page,
        page_size=page_size,
    )
    return _paginar(request, total, [ArticuloListOut.desde(r) for r in rows], page, page_size)


@router.get("/articulos/bajo_stock", response_model=list[ArticuloOut], responses=_ERRORES_GET)
async def articulos_bajo_stock(
    session: SessionDep,
    minimo: str | None = Query(None),
) -> list[ArticuloOut]:
    """ArticuloViewSet.bajo_stock."""
    if minimo is None:
        valor_minimo: float = 10.0
    else:
        try:
            valor_minimo = float(minimo)
        except (ValueError, TypeError):
            valor_minimo = 10.0
    rows = await queries.articulos_bajo_stock(session, valor_minimo)
    return [ArticuloOut.desde(r) for r in rows]


@router.get("/articulos/inactivos", response_model=list[ArticuloOut], responses=_ERRORES_GET)
async def articulos_inactivos(session: SessionDep) -> list[ArticuloOut]:
    """ArticuloViewSet.inactivos."""
    rows = await queries.articulos_inactivos(session)
    return [ArticuloOut.desde(r) for r in rows]


@router.get("/articulos/buscar_codigo", response_model=ArticuloOut, responses=_ERRORES_GET)
async def buscar_articulo_por_codigo(
    session: SessionDep,
    codigo: str | None = Query(None),
) -> ArticuloOut | JSONResponse:
    """ArticuloViewSet.buscar_codigo."""
    codigo_limpio = (codigo or "").strip()
    if not codigo_limpio:
        return _error(
            status.HTTP_400_BAD_REQUEST,
            {"error": "Debe proporcionar un código de barras"},
        )
    row = await queries.buscar_articulo_por_codigo(session, codigo_limpio)
    if row is None:
        return _error(status.HTTP_404_NOT_FOUND, {"error": "Artículo no encontrado"})
    return ArticuloOut.desde(row)


@router.get("/articulos/costo_por_almacen", response_model=dict[str, Any], responses=_ERRORES_GET)
async def articulo_costo_por_almacen(
    session: SessionDep,
    articul: str | None = Query(None),
    almacen: str | None = Query(None),
) -> dict[str, Any] | JSONResponse:
    """ArticuloViewSet.costo_por_almacen."""
    articulo_clave = (articul or "").strip()
    almacen_codigo = (almacen if almacen is not None else "A").strip().upper()
    if not articulo_clave:
        return _error(
            status.HTTP_400_BAD_REQUEST,
            {"error": "Debe proporcionar la clave del artículo (parámetro: articul)"},
        )
    resultado = await queries.articulo_costo_por_almacen(session, articulo_clave, almacen_codigo)
    if resultado is None:
        return _error(
            status.HTTP_404_NOT_FOUND,
            {"error": f'Artículo con clave "{articulo_clave}" no encontrado'},
        )
    articulo, unidad, costo = resultado
    return {
        "carclave": articulo_clave,
        "cariva": float(articulo.cariva or 0),
        "aacostpro": float(costo or 0),
        "cardescri": articulo.cardescri,
        "carunimed": unidad if articulo.carunimed else None,
    }


@router.get(
    "/articulos/{carclave}/almacenes",
    response_model=list[ArticuloAlmacenDetailOut],
    responses=_ERRORES_GET,
)
async def articulo_almacenes(carclave: str, session: SessionDep) -> list[ArticuloAlmacenDetailOut]:
    """ArticuloViewSet.almacenes."""
    resultado = await queries.articulo_almacenes(session, carclave)
    if resultado is None:
        raise not_found_modelo("escartic")
    clave, descripcion, almacenes = resultado
    return [ArticuloAlmacenDetailOut.desde(a, clave, descripcion) for a in almacenes]


@router.get("/articulos/{carclave}", response_model=ArticuloOut, responses=_ERRORES_GET)
async def obtener_articulo(carclave: str, session: SessionDep) -> ArticuloOut:
    """ArticuloViewSet.retrieve."""
    row = await queries.obtener_articulo(session, carclave)
    if row is None:
        raise not_found_modelo("escartic")
    return ArticuloOut.desde(row)


# ============================================================================
# Artículos por almacén
# ============================================================================


@router.get("/articulos-almacen", response_model=dict[str, Any], responses=_ERRORES_GET)
async def listar_articulos_almacen(
    request: Request,
    session: SessionDep,
    aaarticul: str | None = Query(None),
    aaalmacen: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """ArticuloAlmacenViewSet.list paginado y filtrado."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_articulos_almacen(
        session, aaarticul=aaarticul, aaalmacen=aaalmacen
    )
    rows = await queries.listar_articulos_almacen(
        session,
        aaarticul=aaarticul,
        aaalmacen=aaalmacen,
        page=page,
        page_size=page_size,
    )
    return _paginar(
        request,
        total,
        [ArticuloAlmacenOut.desde(r) for r in rows],
        page,
        page_size,
    )


@router.get(
    "/articulos-almacen/inventario-por-almacen",
    response_model=dict[str, float],
    responses=_ERRORES_GET,
)
async def inventario_por_almacen(
    session: SessionDep,
    almacen: str | None = Query(None),
) -> dict[str, float] | JSONResponse:
    """ArticuloAlmacenViewSet.inventario_por_almacen."""
    codigo = (almacen or "").strip()
    if not codigo:
        return _error(
            status.HTTP_400_BAD_REQUEST,
            {"error": "El parámetro almacen es obligatorio"},
        )
    rows = await queries.inventario_por_almacen(session, codigo)
    return {str(clave): float(inv or 0) for clave, inv in rows}


@router.get(
    "/articulos-almacen/catalogo-por-almacen",
    response_model=list[dict[str, Any]],
    responses=_ERRORES_GET,
)
async def catalogo_por_almacen(
    session: SessionDep,
    almacen: str | None = Query(None),
) -> list[dict[str, Any]] | JSONResponse:
    """ArticuloAlmacenViewSet.catalogo_por_almacen."""
    codigo = (almacen or "").strip()
    if not codigo:
        return _error(
            status.HTTP_400_BAD_REQUEST,
            {"error": "El parámetro almacen es obligatorio"},
        )
    rows = await queries.catalogo_por_almacen(session, codigo)
    return [
        {
            "carclave": str(clave).strip(),
            "cardescri": str(descri or "").strip(),
            "unidad_nombre": str(unidad or "").strip(),
            "aainventa": float(inv or 0),
        }
        for clave, descri, unidad, inv in rows
    ]


@router.get(
    "/articulos-almacen/inventario-producto",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def inventario_producto(
    session: SessionDep,
    clave: str | None = Query(None),
) -> dict[str, Any] | JSONResponse:
    """ArticuloAlmacenViewSet.inventario_producto."""
    clave_limpia = (clave or "").strip()
    if not clave_limpia:
        return _error(
            status.HTTP_400_BAD_REQUEST,
            {"success": False, "message": "La clave del producto es obligatoria"},
        )
    resultado = await queries.producto_e_inventario(session, clave_limpia)
    if resultado is None:
        return _error(
            status.HTTP_404_NOT_FOUND,
            {
                "success": False,
                "message": f'No se encontró el producto con clave "{clave_limpia}"',
            },
        )
    producto, registros = resultado
    inventario: list[dict[str, Any]] = []
    for d in registros:
        item: dict[str, Any] = {
            "almacen": d.aaalmacen,
            "inventario": float(d.aainventa or 0),
            "stock": float(d.aaestock or 0),
            "costo_promedio": float(d.aacostpro or 0),
            "cantidad_comprada": float(d.aacancomc or 0),
            "cantidad_comprada_sf": float(d.aacancoms or 0),
            "cantidad_vendida": float(d.aacanvenc or 0),
            "cantidad_vendida_sf": float(d.aacanvens or 0),
            "inv_cf": float((d.aainventa or 0) * (d.aacostpro or 0)),
            "inv_sf": float((d.aainventa or 0) * (d.aacostpro or 0)),
            "proc_sal": "SI" if d.aaproceso else "NO",
            "proc_ent": "SI" if d.aaproceso else "NO",
            "utilidad": float(d.aautilida or 0),
            "perdida": float(d.aaperdida or 0),
            "ultimo_costo": float(d.aaulticos or 0),
            "aaindiexp": float(d.aaindiexp),
            "aainditie": float(d.aainditie),
            "situacion": "checked" if d.aasituaci else "",
        }
        for i in range(1, 11):
            if i < 10:
                item[f"peescala{i}"] = float(getattr(d, f"aaescala{i}") or 0)
                item[f"pegananc{i}"] = float(getattr(d, f"aagananc{i}") or 0)
                item[f"peprecio{i}"] = float(getattr(d, f"aaprecio{i}") or 0)
            else:
                item["peescal10"] = float(d.aaescal10 or 0)
                item["peganan10"] = float(d.aaganan10 or 0)
                item["pepreci10"] = float(d.aapreci10 or 0)
        for i in range(1, 11):
            if i < 10:
                item[f"pemonpre{i}"] = float(getattr(d, f"aamonpre{i}") or 0)
            else:
                item["pemonpr10"] = float(d.aamonpr10 or 0)
        inventario.append(item)
    return {
        "success": True,
        "producto": {
            "clave": producto[0],
            "descripcion": producto[1],
            "marca": producto[2] if producto[2] is not None else "Sin marca",
            "unidad": producto[3] if producto[3] is not None else "Sin unidad",
        },
        "inventario_almacenes": inventario,
    }


@router.get(
    "/articulos-almacen/{id_}",
    response_model=ArticuloAlmacenOut,
    responses=_ERRORES_GET,
)
async def obtener_articulo_almacen(id_: int, session: SessionDep) -> ArticuloAlmacenOut:
    """ArticuloAlmacenViewSet.retrieve."""
    row = await queries.obtener_articulo_almacen(session, id_)
    if row is None:
        raise not_found_modelo("esdartal")
    return ArticuloAlmacenOut.desde(row)


# ============================================================================
# Parámetros
# ============================================================================


@router.get("/parametros", response_model=dict[str, Any], responses=_ERRORES_GET)
async def listar_parametros(
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """ParametrosViewSet.list."""
    page, page_size = normalizar_paginacion(page, page_size)

    async def calcular() -> dict[str, Any]:
        total = await queries.contar_parametros(session)
        rows = await queries.listar_parametros(
            session, ordering=ordering, page=page, page_size=page_size
        )
        base_url = str(request.base_url)
        resultados = [ParametrosOut.desde(r, base_url).model_dump(mode="json") for r in rows]
        return _paginar(request, total, resultados, page, page_size)

    return await cache.obtener_o_calcular(cache.clave("inventario:parametros", request), calcular)


@router.get("/parametros/{id_}", response_model=ParametrosOut, responses=_ERRORES_GET)
async def obtener_parametro(
    id_: int,
    request: Request,
    session: SessionDep,
    cache: CacheCatalogosDep,
) -> ParametrosOut:
    """ParametrosViewSet.retrieve."""

    async def calcular() -> dict[str, Any] | None:
        row = await queries.obtener_parametro(session, id_)
        if row is None:
            return None
        return ParametrosOut.desde(row, str(request.base_url)).model_dump(mode="json")

    resultado = await cache.obtener_o_calcular(
        cache.clave("inventario:parametros", request), calcular
    )
    if resultado is None:
        raise not_found_modelo("estparam")
    return ParametrosOut.model_validate(resultado)


# ============================================================================
# Escalas de precios por almacén
# ============================================================================


@router.get("/escalas-precios", response_model=dict[str, Any], responses=_ERRORES_GET)
async def listar_escalas_precios(
    request: Request,
    session: SessionDep,
    pealmacen: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """PlazosEntregaViewSet.list."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_escalas(session, pealmacen=pealmacen)
    rows = await queries.listar_escalas(
        session, pealmacen=pealmacen, page=page, page_size=page_size
    )
    return _paginar(request, total, [EscalaPreciosOut.desde(r) for r in rows], page, page_size)


@router.get(
    "/escalas-precios/resumen",
    response_model=list[dict[str, Any]],
    responses=_ERRORES_GET,
)
async def resumen_escalas_precios(session: SessionDep) -> list[dict[str, Any]]:
    """PlazosEntregaViewSet.resumen."""
    escalas = await queries.listar_escalas_resumen(session)
    data: list[dict[str, Any]] = []
    for escala in escalas:
        item: dict[str, Any] = {
            "id": escala.pealmacen,
            "aplicacion_nube": escala.peaplinub,
            "master_nube": escala.pemastnub,
            "master_local": escala.pemastloc,
            "estado": escala.peestado,
            "peindiexp": float(escala.peindiexp),
            "fecha": fecha_drf(escala.pefechmod),
        }
        for i in range(1, 11):
            escala_key = f"peescala{i}" if i < 10 else "peescal10"
            ganancia_key = f"pegananc{i}" if i < 10 else "peganan10"
            monedero_key = f"pemonpre{i}" if i < 10 else "pemonpr10"
            item[f"escala{i}"] = _float_o_none(getattr(escala, escala_key))
            item[f"ganancia{i}"] = _float_o_none(getattr(escala, ganancia_key))
            item[f"monedero{i}"] = _float_o_none(getattr(escala, monedero_key))
        data.append(item)
    return data


@router.get("/escalas-precios/total", response_model=dict[str, int], responses=_ERRORES_GET)
async def total_escalas_precios(session: SessionDep) -> dict[str, int]:
    """PlazosEntregaViewSet.total."""
    return {"total": await queries.total_escalas(session)}


@router.get(
    "/escalas-precios/comparar-mastloc",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def comparar_mastloc(
    session: SessionDep,
    origen: str | None = Query(None),
    destino: str | None = Query(None),
) -> dict[str, Any] | JSONResponse:
    """PlazosEntregaViewSet.comparar_mastloc."""
    codigo_origen = (origen or "").strip().upper()
    codigo_destino = (destino or "").strip().upper()
    if not codigo_origen or not codigo_destino:
        return _error(
            status.HTTP_400_BAD_REQUEST,
            {"error": "Los parámetros origen y destino son obligatorios"},
        )
    reg_origen = await queries.obtener_escala(session, codigo_origen)
    if reg_origen is None:
        return _error(
            status.HTTP_404_NOT_FOUND,
            {"error": f'No se encontró el almacén origen "{codigo_origen}"'},
        )
    reg_destino = await queries.obtener_escala(session, codigo_destino)
    if reg_destino is None:
        return _error(
            status.HTTP_404_NOT_FOUND,
            {"error": f'No se encontró el almacén destino "{codigo_destino}"'},
        )
    return {
        "origen": codigo_origen,
        "destino": codigo_destino,
        "pemastloc_origen": reg_origen.pemastloc,
        "pemastloc_destino": reg_destino.pemastloc,
        "son_iguales": (reg_origen.pemastloc or "").strip()
        == (reg_destino.pemastloc or "").strip(),
    }


@router.get("/escalas-precios/{pealmacen}", response_model=EscalaPreciosOut, responses=_ERRORES_GET)
async def obtener_escala_precio(pealmacen: str, session: SessionDep) -> EscalaPreciosOut:
    """PlazosEntregaViewSet.retrieve."""
    row = await queries.obtener_escala(session, pealmacen)
    if row is None:
        raise not_found_modelo("esdplaes")
    return EscalaPreciosOut.desde(row)


# ============================================================================
# Inventario físico
# ============================================================================


@router.get("/fisico", response_model=dict[str, Any], responses=_ERRORES_GET)
async def listar_inventarios_fisicos(
    request: Request,
    session: SessionDep,
    inestado: str | None = Query(None),
    ina: str | None = Query(None),
    inb: str | None = Query(None),
    inc: str | None = Query(None),
    ind: str | None = Query(None),
    inconfigu: str | None = Query(None),
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """InventarioFisicoViewSet.list."""
    page, page_size = normalizar_paginacion(page, page_size)
    f_inestado = _bool_null(inestado)
    f_ina = _bool_null(ina)
    f_inb = _bool_null(inb)
    f_inc = _bool_null(inc)
    f_ind = _bool_null(ind)
    f_inconfigu = _bool_null(inconfigu)
    total = await queries.contar_inventarios_fisicos(
        session,
        inestado=f_inestado,
        ina=f_ina,
        inb=f_inb,
        inc=f_inc,
        ind=f_ind,
        inconfigu=f_inconfigu,
        search=search,
    )
    rows = await queries.listar_inventarios_fisicos(
        session,
        inestado=f_inestado,
        ina=f_ina,
        inb=f_inb,
        inc=f_inc,
        ind=f_ind,
        inconfigu=f_inconfigu,
        search=search,
        ordering=ordering,
        page=page,
        page_size=page_size,
    )
    return _paginar(
        request,
        total,
        [FisicoListOut.desde(r[0], r[1]) for r in rows],
        page,
        page_size,
    )


@router.get("/fisico/{inconsecu}", response_model=FisicoOut, responses=_ERRORES_GET)
async def obtener_inventario_fisico(inconsecu: str, session: SessionDep) -> FisicoOut:
    """InventarioFisicoViewSet.retrieve."""
    row = await queries.obtener_inventario_fisico(session, inconsecu)
    if row is None:
        raise not_found_modelo("estinven")
    return FisicoOut.desde(row)


# ============================================================================
# Detalle de inventario físico
# ============================================================================


@router.get("/fisico-detalle", response_model=dict[str, Any], responses=_ERRORES_GET)
async def listar_detalles_fisicos(
    request: Request,
    session: SessionDep,
    inconsinv: str | None = Query(None),
    inestado: str | None = Query(None),
    inresulta: str | None = Query(None),
    inarticul: str | None = Query(None),
    search: str | None = Query(None),
    ordering: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """InventarioFisicoDetalleViewSet.list."""
    page, page_size = normalizar_paginacion(page, page_size)
    estado = _bool_null(inestado)
    total = await queries.contar_detalles_fisicos(
        session,
        inconsinv=inconsinv,
        inestado=estado,
        inresulta=inresulta,
        inarticul=inarticul,
        search=search,
    )
    rows = await queries.listar_detalles_fisicos(
        session,
        inconsinv=inconsinv,
        inestado=estado,
        inresulta=inresulta,
        inarticul=inarticul,
        search=search,
        ordering=ordering,
        page=page,
        page_size=page_size,
    )
    return _paginar(
        request,
        total,
        [FisicoDetalleOut.desde(r) for r in rows],
        page,
        page_size,
    )


def _parsear_pk_detalle(pk: str) -> tuple[str, datetime, str] | None:
    try:
        valores = json.loads(pk)
    except (ValueError, TypeError):
        return None
    if not isinstance(valores, list) or len(valores) != 3:
        return None
    if not all(isinstance(valor, str) for valor in valores):
        return None
    try:
        infechhor = datetime.fromisoformat(valores[1])
    except ValueError:
        return None
    return valores[0], infechhor, valores[2]


@router.get("/fisico-detalle/{pk}", response_model=FisicoDetalleOut, responses=_ERRORES_GET)
async def obtener_detalle_fisico(pk: str, session: SessionDep) -> FisicoDetalleOut:
    """InventarioFisicoDetalleViewSet.retrieve por PK compuesta."""
    partes = _parsear_pk_detalle(pk)
    if partes is None:
        raise not_found()
    row = await queries.obtener_detalle_fisico(session, *partes)
    if row is None:
        raise not_found()
    return FisicoDetalleOut.desde(row)
