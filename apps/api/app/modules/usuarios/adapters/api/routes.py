"""Rutas de autenticación y de usuarios (lectura) bajo /api/v2."""

from typing import Annotated, Any, cast

from fastapi import APIRouter, Depends, Query, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.errors import ApiError, authentication_failed, detail, not_found_modelo
from app.core.security import TokenError
from app.modules.usuarios.adapters.api.deps import (
    CurrentUser,
    get_autenticacion,
    get_usuarios_queries,
)
from app.modules.usuarios.adapters.api.schemas import (
    NivelOut,
    PerfilOut,
    PermisoTareaOut,
    TareaOut,
    TokenObtainIn,
    TokenPairOut,
    TokenRefreshIn,
    TokenRefreshOut,
    TokenVerifyIn,
    UsuarioOut,
)
from app.modules.usuarios.adapters.db.models import (
    AuthUser,
    Escnivus,
    Esctarea,
    Escusuar,
    Esdtarpe,
    PerfilUsuario,
)
from app.modules.usuarios.adapters.db.repository import SqlUsuariosQueries
from app.modules.usuarios.application import queries
from app.modules.usuarios.application.auth import Autenticacion
from app.modules.usuarios.application.errors import (
    ErrorAutenticacion,
    TokenRevocadoEnVerify,
)
from app.modules.usuarios.domain.entities import CUSCLAVE_PLANTILLA
from app.shared.drf import leer_cuerpo, validar_char_fields
from app.shared.formatos import fecha_hora_drf
from app.shared.pagination import PageNumberPagination, normalizar_paginacion

auth_router = APIRouter(prefix="/auth", tags=["auth"])
usuarios_router = APIRouter(prefix="/usuarios", tags=["usuarios"])
niveles_router = APIRouter(prefix="/niveles-usuario", tags=["usuarios"])
tareas_router = APIRouter(prefix="/tareas", tags=["usuarios"])
tareas_permisos_router = APIRouter(prefix="/tareas-permisos", tags=["usuarios"])
perfiles_router = APIRouter(prefix="/perfiles-usuario", tags=["usuarios"])

Auth = Annotated[Autenticacion, Depends(get_autenticacion)]
Queries = Annotated[SqlUsuariosQueries, Depends(get_usuarios_queries)]
Session = Annotated[AsyncSession, Depends(get_session)]

_ERRORES_AUTH: dict[int | str, dict[str, Any]] = {
    400: {"description": "Errores de validación con formato DRF"},
    401: {"description": "Credenciales o token inválidos (formato SimpleJWT)"},
}

_ERRORES_GET: dict[int | str, dict[str, Any]] = {
    401: {"description": "Credenciales o token inválidos (formato SimpleJWT)"},
    404: {"description": "No encontrado"},
}


def _cuerpo_openapi(modelo: type[TokenObtainIn | TokenRefreshIn | TokenVerifyIn]) -> dict[str, Any]:
    return {
        "requestBody": {
            "required": True,
            "content": {"application/json": {"schema": modelo.model_json_schema()}},
        }
    }


def _token_invalido(exc: TokenError) -> ApiError:
    return authentication_failed(detail(exc.mensaje, "token_not_valid"))


def _usuario_no_encontrado() -> JSONResponse:
    return JSONResponse(
        {"error": "Usuario no encontrado en el sistema"}, status_code=status.HTTP_404_NOT_FOUND
    )


# ============================================================================
# auth
# ============================================================================


@auth_router.post(
    "/token",
    response_model=TokenPairOut,
    responses=_ERRORES_AUTH,
    openapi_extra=_cuerpo_openapi(TokenObtainIn),
)
async def obtener_token(request: Request, auth: Auth) -> TokenPairOut:
    datos = validar_char_fields(await leer_cuerpo(request), ["username", "password"])
    try:
        tokens = await auth.iniciar_sesion(datos["username"], datos["password"])
    except ErrorAutenticacion as exc:
        raise authentication_failed(detail(exc.mensaje, exc.code)) from exc
    return TokenPairOut(refresh=tokens.refresh, access=tokens.access)


@auth_router.post(
    "/token/refresh",
    response_model=TokenRefreshOut,
    responses=_ERRORES_AUTH,
    openapi_extra=_cuerpo_openapi(TokenRefreshIn),
)
async def refrescar_token(request: Request, auth: Auth) -> TokenRefreshOut:
    datos = validar_char_fields(await leer_cuerpo(request), ["refresh"])
    try:
        tokens = await auth.refrescar(datos["refresh"])
    except TokenError as exc:
        raise _token_invalido(exc) from exc
    except ErrorAutenticacion as exc:
        raise authentication_failed(detail(exc.mensaje, exc.code)) from exc
    return TokenRefreshOut(**tokens)


@auth_router.post(
    "/token/verify",
    responses=_ERRORES_AUTH,
    openapi_extra=_cuerpo_openapi(TokenVerifyIn),
)
async def verificar_token(request: Request, auth: Auth) -> dict[str, Any]:
    datos = validar_char_fields(await leer_cuerpo(request), ["token"])
    try:
        await auth.verificar(datos["token"])
    except TokenError as exc:
        raise _token_invalido(exc) from exc
    except TokenRevocadoEnVerify as exc:
        raise ApiError(
            status.HTTP_400_BAD_REQUEST, {"non_field_errors": ["Token is blacklisted"]}
        ) from exc
    return {}


# ============================================================================
# niveles-usuario
# ============================================================================


@niveles_router.get(
    "/",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_niveles_paginado(
    request: Request,
    session: Session,
    usuario: CurrentUser,
    search: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """NivelUsuarioViewSet.list con paginación y búsqueda."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_niveles(session, search=search)
    rows = await queries.listar_niveles(session, search=search, page=page, page_size=page_size)
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    return paginacion.get_paginated_response(
        total=total,
        results=cast(list[object], [NivelOut.desde(r) for r in rows]),
        base_url=str(request.url),
        extra_params={"search": search},
    )


@niveles_router.get(
    "/{cnuclave}",
    response_model=NivelOut,
    responses=_ERRORES_GET,
)
async def obtener_nivel(
    cnuclave: str, session: Session, usuario: CurrentUser
) -> NivelOut | JSONResponse:
    """NivelUsuarioViewSet.retrieve."""
    row = await queries.obtener_nivel(session, cnuclave)
    if row is None:
        raise not_found_modelo("escnivus")
    return NivelOut.desde(row)


# ============================================================================
# usuarios
# ============================================================================


@usuarios_router.get(
    "/me",
    response_model=UsuarioOut,
    responses={404: {"description": '{"error": "Usuario no encontrado en el sistema"}'}},
)
async def me(request: Request, session: Session, usuario: CurrentUser) -> UsuarioOut | JSONResponse:
    """UsuarioViewSet.me (`GET /api/usuarios/me/` en Django)."""
    stmt = (
        select(Escusuar, Escnivus.cnudescri)
        .outerjoin(Escnivus, Escnivus.cnuclave == Escusuar.cunivusu)
        .where(Escusuar.cususuario == usuario.cuenta.username)
    )
    result = await session.execute(stmt)
    fila = result.first()
    if fila is None:
        return _usuario_no_encontrado()
    r = cast(Any, fila)
    return UsuarioOut(
        usuclave=r.Escusuar.cusclave,
        usuusuar=r.Escusuar.cususuario,
        codnive=r.Escusuar.cunivusu,
        usunombr=r.Escusuar.cusnombre,
        usuapell=r.Escusuar.cusapelli,
        usuemail=r.Escusuar.cusemail,
        usualmac=r.Escusuar.cusalmace,
        usutelef=r.Escusuar.custelef,
        usuactiv=r.Escusuar.cusactivo,
        usuultac=fecha_hora_drf(r.Escusuar.cusfecult),
        nivel_nombre=r[1],
    )


@usuarios_router.get(
    "/mis-tareas",
    response_model=list[PermisoTareaOut],
    responses={404: {"description": '{"error": "Usuario no encontrado en el sistema"}'}},
)
async def mis_tareas(
    session: Session, usuario: CurrentUser
) -> list[PermisoTareaOut] | JSONResponse:
    """TareaPermisoViewSet.mis_tareas (`GET /api/tareas-permisos/mis_tareas/` en Django)."""
    if usuario.cusclave is None or usuario.cusclave == CUSCLAVE_PLANTILLA:
        return _usuario_no_encontrado()
    stmt = (
        select(
            Esdtarpe,
            Esctarea.ctadescri,
            Esctarea.ctainterf,
            Esctarea.ctacomando,
            Esctarea.ctamodal,
            Esctarea.ctaedicio,
            Esctarea.ctaconsul,
            Escusuar.cusnombre,
        )
        .outerjoin(Esctarea, Esctarea.ctaclave == Esdtarpe.tpconstar)
        .outerjoin(Escusuar, Escusuar.cusclave == Esdtarpe.tpconsusu)
        .where(
            Esdtarpe.tpconsusu == usuario.cusclave,
            Esdtarpe.tppermiso.is_(True),
        )
    )
    result = await session.execute(stmt)
    return [
        PermisoTareaOut(
            tpconsec=r[0].id,
            codtare=r[0].tpconstar,
            codusu=r[0].tpconsusu,
            codnive=r[0].tpconsniv,
            tppermis=r[0].tppermiso,
            tarea_nombre=r[1] or "",
            usuario_nombre=r[7] or "",
            tarinter=r[2],
            ctacomando=r[3],
            ctamodal=r[4],
            ctaedicio=r[5],
            ctaconsul=r[6],
        )
        for r in result
    ]


@usuarios_router.get(
    "/activos",
    response_model=list[UsuarioOut],
    responses=_ERRORES_GET,
)
async def usuarios_activos(session: Session, usuario: CurrentUser) -> list[UsuarioOut]:
    """UsuarioViewSet.activos (`GET /api/usuarios/activos/` en Django)."""
    stmt = (
        select(Escusuar, Escnivus.cnudescri)
        .outerjoin(Escnivus, Escnivus.cnuclave == Escusuar.cunivusu)
        .where(Escusuar.cusactivo.is_(True))
        .order_by(Escusuar.cusclave)
    )
    result = await session.execute(stmt)
    return [
        UsuarioOut(
            usuclave=r[0].cusclave,
            usuusuar=r[0].cususuario,
            codnive=r[0].cunivusu,
            usunombr=r[0].cusnombre,
            usuapell=r[0].cusapelli,
            usuemail=r[0].cusemail,
            usualmac=r[0].cusalmace,
            usutelef=r[0].custelef,
            usuactiv=r[0].cusactivo,
            usuultac=fecha_hora_drf(r[0].cusfecult),
            nivel_nombre=r[1],
        )
        for r in result
    ]


@usuarios_router.get(
    "/",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_usuarios_paginado(
    request: Request,
    session: Session,
    usuario: CurrentUser,
    cunivusu: str | None = Query(None),
    cusactivo: bool | None = Query(None),
    search: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """UsuarioViewSet.list con paginación, filtros y búsqueda (DRF-compatible)."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_usuarios(
        session, filtro_nivel=cunivusu, filtro_activo=cusactivo, search=search
    )
    rows = await queries.listar_usuarios(
        session,
        filtro_nivel=cunivusu,
        filtro_activo=cusactivo,
        search=search,
        page=page,
        page_size=page_size,
    )
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    resultados: list[object] = [
        UsuarioOut(
            usuclave=r[0].cusclave,
            usuusuar=r[0].cususuario,
            codnive=r[0].cunivusu,
            usunombr=r[0].cusnombre,
            usuapell=r[0].cusapelli,
            usuemail=r[0].cusemail,
            usualmac=r[0].cusalmace,
            usutelef=r[0].custelef,
            usuactiv=r[0].cusactivo,
            usuultac=fecha_hora_drf(r[0].cusfecult),
            nivel_nombre=r[1],
        )
        for r in rows
    ]
    return paginacion.get_paginated_response(
        total=total,
        results=resultados,
        base_url=str(request.url),
        extra_params={
            "cunivusu": cunivusu,
            "cusactivo": cusactivo,
            "search": search,
        },
    )


@usuarios_router.get(
    "/{cusclave}",
    response_model=UsuarioOut,
    responses=_ERRORES_GET,
)
async def obtener_usuario(
    cusclave: str, session: Session, usuario: CurrentUser
) -> UsuarioOut | JSONResponse:
    """UsuarioViewSet.retrieve."""
    stmt = (
        select(Escusuar, Escnivus.cnudescri)
        .outerjoin(Escnivus, Escnivus.cnuclave == Escusuar.cunivusu)
        .where(Escusuar.cusclave == cusclave)
    )
    result = await session.execute(stmt)
    fila = result.first()
    if fila is None:
        raise not_found_modelo("escusuar")
    r = cast(Any, fila)
    return UsuarioOut(
        usuclave=r.Escusuar.cusclave,
        usuusuar=r.Escusuar.cususuario,
        codnive=r.Escusuar.cunivusu,
        usunombr=r.Escusuar.cusnombre,
        usuapell=r.Escusuar.cusapelli,
        usuemail=r.Escusuar.cusemail,
        usualmac=r.Escusuar.cusalmace,
        usutelef=r.Escusuar.custelef,
        usuactiv=r.Escusuar.cusactivo,
        usuultac=fecha_hora_drf(r.Escusuar.cusfecult),
        nivel_nombre=r[1],
    )


# ============================================================================
# tareas
# ============================================================================


@tareas_router.get(
    "/",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_tareas_paginado(
    request: Request,
    session: Session,
    usuario: CurrentUser,
    search: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """TareaViewSet.list con paginación y búsqueda."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_tareas(session, search=search)
    rows = await queries.listar_tareas(session, search=search, page=page, page_size=page_size)
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    return paginacion.get_paginated_response(
        total=total,
        results=cast(
            list[object],
            [
                TareaOut(
                    tarclave=r.ctaclave,
                    tardescr=r.ctadescri,
                    tarinter=r.ctainterf,
                    ctacomando=r.ctacomando,
                    ctamodal=r.ctamodal,
                    ctaedicio=r.ctaedicio,
                    ctaconsul=r.ctaconsul,
                )
                for r in rows
            ],
        ),
        base_url=str(request.url),
        extra_params={"search": search},
    )


@tareas_router.get(
    "/{ctaclave}",
    response_model=TareaOut,
    responses=_ERRORES_GET,
)
async def obtener_tarea(
    ctaclave: str, session: Session, usuario: CurrentUser
) -> TareaOut | JSONResponse:
    """TareaViewSet.retrieve."""
    stmt = select(Esctarea).where(Esctarea.ctaclave == ctaclave)
    result = await session.execute(stmt)
    row = result.scalars().first()
    if row is None:
        raise not_found_modelo("esctarea")
    return TareaOut(
        tarclave=row.ctaclave,
        tardescr=row.ctadescri,
        tarinter=row.ctainterf,
        ctacomando=row.ctacomando,
        ctamodal=row.ctamodal,
        ctaedicio=row.ctaedicio,
        ctaconsul=row.ctaconsul,
    )


# ============================================================================
# tareas-permisos
# ============================================================================


@tareas_permisos_router.get(
    "/",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_tareas_permisos_paginado(
    request: Request,
    session: Session,
    usuario: CurrentUser,
    tpconsusu: str | None = Query(None),
    tpconstar: str | None = Query(None),
    tpconsniv: str | None = Query(None),
    codusu: str | None = Query(None),
    codtare: str | None = Query(None),
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """TareaPermisoViewSet.list con paginación y filtros."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_tareas_permisos(
        session,
        filtro_usuario=tpconsusu,
        filtro_tarea=tpconstar,
        filtro_nivel=tpconsniv,
        filtro_usuario_alias=codusu,
        filtro_tarea_alias=codtare,
    )
    rows = await queries.listar_tareas_permisos(
        session,
        filtro_usuario=tpconsusu,
        filtro_tarea=tpconstar,
        filtro_nivel=tpconsniv,
        filtro_usuario_alias=codusu,
        filtro_tarea_alias=codtare,
        page=page,
        page_size=page_size,
    )
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    return paginacion.get_paginated_response(
        total=total,
        results=cast(
            list[object],
            [
                PermisoTareaOut(
                    tpconsec=r[0].id,
                    codtare=r[0].tpconstar,
                    codusu=r[0].tpconsusu,
                    codnive=r[0].tpconsniv,
                    tppermis=r[0].tppermiso,
                    tarea_nombre=r[1] or "",
                    usuario_nombre=r[2] or "",
                    tarinter=r[3],
                    ctacomando=r[4],
                    ctamodal=r[5] or False,
                    ctaedicio=r[6] or False,
                    ctaconsul=r[7] or False,
                )
                for r in rows
            ],
        ),
        base_url=str(request.url),
        extra_params={
            "tpconsusu": tpconsusu,
            "tpconstar": tpconstar,
            "tpconsniv": tpconsniv,
            "codusu": codusu,
            "codtare": codtare,
        },
    )


@tareas_permisos_router.get(
    "/{id}",
    response_model=PermisoTareaOut,
    responses=_ERRORES_GET,
)
async def obtener_tarea_permiso(
    id: int, session: Session, usuario: CurrentUser
) -> PermisoTareaOut | JSONResponse:
    """TareaPermisoViewSet.retrieve."""
    stmt = (
        select(
            Esdtarpe,
            Esctarea.ctadescri,
            Esctarea.ctainterf,
            Esctarea.ctacomando,
            Esctarea.ctamodal,
            Esctarea.ctaedicio,
            Esctarea.ctaconsul,
            Escusuar.cusnombre,
        )
        .outerjoin(Esctarea, Esctarea.ctaclave == Esdtarpe.tpconstar)
        .outerjoin(Escusuar, Escusuar.cusclave == Esdtarpe.tpconsusu)
        .where(Esdtarpe.id == id)
    )
    result = await session.execute(stmt)
    fila = result.first()
    if fila is None:
        raise not_found_modelo("esdtarpe")
    r, ctadescri, ctainterf, ctacomando, ctamodal, ctaedicio, ctaconsul, cusnombre = cast(
        tuple[Any, str | None, str | None, str | None, bool, bool, bool, str | None], fila
    )
    return PermisoTareaOut(
        tpconsec=r.id,
        codtare=r.tpconstar,
        codusu=r.tpconsusu,
        codnive=r.tpconsniv,
        tppermis=r.tppermiso,
        tarea_nombre=ctadescri or "",
        usuario_nombre=cusnombre or "",
        tarinter=ctainterf,
        ctacomando=ctacomando,
        ctamodal=ctamodal,
        ctaedicio=ctaedicio,
        ctaconsul=ctaconsul,
    )


@tareas_permisos_router.get(
    "/plantilla/{codnive}",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def obtener_plantilla(
    codnive: str, session: Session, usuario: CurrentUser
) -> dict[str, Any] | JSONResponse:
    """TareaPermisoViewSet.obtener_plantilla (`url_path='plantilla/{codnive}'`)."""
    if await queries.obtener_nivel(session, codnive) is None:
        return JSONResponse(
            {"error": "Nivel de usuario no encontrado"}, status_code=status.HTTP_404_NOT_FOUND
        )
    tareas = await queries.obtener_plantilla_query(session, codnive)
    return {"nivel": codnive, "tareas": tareas, "total": len(tareas)}


@tareas_permisos_router.get(
    "/niveles-por-tarea/{codtare}",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def niveles_por_tarea(
    codtare: str, session: Session, usuario: CurrentUser
) -> dict[str, Any] | JSONResponse:
    """TareaPermisoViewSet.niveles_por_tarea (`url_path='niveles-por-tarea/{codtare}'`)."""
    if await queries.obtener_tarea(session, codtare) is None:
        return JSONResponse({"error": "Tarea no encontrada"}, status_code=status.HTTP_404_NOT_FOUND)
    filas = await queries.niveles_por_tarea_query(session, codtare)
    niveles = [{"codnive": f[0], "descripcion": f[1]} for f in filas]
    return {"tarea": codtare, "niveles": niveles, "total": len(niveles)}


@tareas_permisos_router.get(
    "/usuarios-por-tarea/{codtare}",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def usuarios_por_tarea(
    codtare: str, session: Session, usuario: CurrentUser
) -> dict[str, Any] | JSONResponse:
    """TareaPermisoViewSet.usuarios_por_tarea (`url_path='usuarios-por-tarea/{codtare}'`)."""
    if await queries.obtener_tarea(session, codtare) is None:
        return JSONResponse({"error": "Tarea no encontrada"}, status_code=status.HTTP_404_NOT_FOUND)
    filas = await queries.usuarios_por_tarea_query(session, codtare)
    usuarios = [
        {
            "codusu": f[0],
            "usuario": f"{f[1]} {f[2]}".strip(),
            "codnive": f[3] or "",
            "nivel": f[4] or "",
        }
        for f in filas
    ]
    return {"tarea": codtare, "usuarios": usuarios, "total": len(usuarios)}


# ============================================================================
# perfiles-usuario
# ============================================================================


@perfiles_router.get(
    "/",
    response_model=dict[str, Any],
    responses=_ERRORES_GET,
)
async def listar_perfiles(
    request: Request,
    session: Session,
    usuario: CurrentUser,
    page: int = Query(1),
    page_size: int = Query(20),
) -> dict[str, Any]:
    """PerfilUsuarioViewSet.list con paginación."""
    page, page_size = normalizar_paginacion(page, page_size)
    total = await queries.contar_perfiles(session)
    filas = await queries.listar_perfiles(session, page=page, page_size=page_size)
    paginacion = PageNumberPagination(page=page, page_size=page_size)
    return paginacion.get_paginated_response(
        total=total,
        results=cast(list[object], [PerfilOut.desde(p, u) for p, u in filas]),
        base_url=str(request.url),
    )


@perfiles_router.get(
    "/{id}",
    response_model=PerfilOut,
    responses=_ERRORES_GET,
)
async def obtener_perfil(
    id: int, session: Session, usuario: CurrentUser
) -> PerfilOut | JSONResponse:
    """PerfilUsuarioViewSet.retrieve."""
    stmt = (
        select(PerfilUsuario, AuthUser)
        .outerjoin(AuthUser, AuthUser.id == PerfilUsuario.user)
        .where(PerfilUsuario.id == id)
    )
    result = await session.execute(stmt)
    fila = result.first()
    if fila is None:
        raise not_found_modelo("PerfilUsuario")
    p, u = cast(tuple[Any, Any], fila)
    return PerfilOut.desde(p, u)
