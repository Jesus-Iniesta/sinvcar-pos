"""Rutas de autenticación y de usuarios (lectura) bajo /api/v2."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import JSONResponse

from app.core.errors import ApiError, authentication_failed, detail
from app.core.security import TokenError
from app.modules.usuarios.adapters.api.deps import (
    CurrentUser,
    get_autenticacion,
    get_usuarios_queries,
)
from app.modules.usuarios.adapters.api.schemas import (
    PermisoTareaOut,
    TokenObtainIn,
    TokenPairOut,
    TokenRefreshIn,
    TokenRefreshOut,
    TokenVerifyIn,
    UsuarioOut,
)
from app.modules.usuarios.adapters.db.repository import SqlUsuariosQueries
from app.modules.usuarios.application import queries
from app.modules.usuarios.application.auth import Autenticacion
from app.modules.usuarios.application.errors import ErrorAutenticacion, TokenRevocadoEnVerify
from app.modules.usuarios.application.errors import UsuarioNoEncontrado as _NoEncontrado
from app.shared.drf import leer_cuerpo, validar_char_fields

auth_router = APIRouter(prefix="/auth", tags=["auth"])
usuarios_router = APIRouter(prefix="/usuarios", tags=["usuarios"])

Auth = Annotated[Autenticacion, Depends(get_autenticacion)]
Queries = Annotated[SqlUsuariosQueries, Depends(get_usuarios_queries)]

_ERRORES_AUTH: dict[int | str, dict[str, Any]] = {
    400: {"description": "Errores de validación con formato DRF"},
    401: {"description": "Credenciales o token inválidos (formato SimpleJWT)"},
}


def _cuerpo_openapi(modelo: type[TokenObtainIn | TokenRefreshIn | TokenVerifyIn]) -> dict[str, Any]:
    # El cuerpo se valida a mano para reproducir los 400 de DRF; esto solo lo documenta.
    return {
        "requestBody": {
            "required": True,
            "content": {"application/json": {"schema": modelo.model_json_schema()}},
        }
    }


def _token_invalido(exc: TokenError) -> ApiError:
    """`InvalidToken(e.args[0])` de TokenViewBase."""
    return authentication_failed(detail(exc.mensaje, "token_not_valid"))


def _usuario_no_encontrado() -> JSONResponse:
    return JSONResponse(
        {"error": "Usuario no encontrado en el sistema"}, status_code=status.HTTP_404_NOT_FOUND
    )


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
        # ValidationError("Token is blacklisted") sin traducir, como SimpleJWT.
        raise ApiError(
            status.HTTP_400_BAD_REQUEST, {"non_field_errors": ["Token is blacklisted"]}
        ) from exc
    return {}


@usuarios_router.get(
    "/me",
    response_model=UsuarioOut,
    responses={404: {"description": '{"error": "Usuario no encontrado en el sistema"}'}},
)
async def me(usuario: CurrentUser, q: Queries) -> UsuarioOut | JSONResponse:
    """UsuarioViewSet.me (`GET /api/usuarios/me/` en Django)."""
    try:
        perfil = await queries.perfil_actual(q, usuario.cuenta.username)
    except _NoEncontrado:
        return _usuario_no_encontrado()
    return UsuarioOut.desde(perfil)


@usuarios_router.get(
    "/mis-tareas",
    response_model=list[PermisoTareaOut],
    responses={404: {"description": '{"error": "Usuario no encontrado en el sistema"}'}},
)
async def mis_tareas(usuario: CurrentUser, q: Queries) -> list[PermisoTareaOut] | JSONResponse:
    """TareaPermisoViewSet.mis_tareas (`GET /api/tareas-permisos/mis_tareas/` en Django)."""
    try:
        permisos = await queries.mis_tareas(q, usuario.cusclave)
    except _NoEncontrado:
        return _usuario_no_encontrado()
    return [PermisoTareaOut.desde(p) for p in permisos]
