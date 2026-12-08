"""Dependencias FastAPI de autenticación y permisos.

Otros módulos las importan desde aquí: `current_user` y `require_tarea`.
"""

from collections.abc import Awaitable, Callable
from typing import Annotated

from fastapi import Depends, Request
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.db import get_session
from app.core.errors import authentication_failed, detail, not_authenticated, permission_denied
from app.core.i18n import Msg
from app.core.redis import get_redis
from app.core.security import JWTService, TokenError
from app.core.uow import UnitOfWork
from app.modules.usuarios.adapters.cache.redis import RedisRevocacionTokens, RedisTareasCache
from app.modules.usuarios.adapters.db.repository import SqlCuentasRepository, SqlUsuariosQueries
from app.modules.usuarios.application.auth import Autenticacion
from app.modules.usuarios.application.errors import ErrorAutenticacion
from app.modules.usuarios.application.queries import tiene_tarea
from app.modules.usuarios.domain.entities import UsuarioActual

AUTH_HEADER_TYPE = b"Bearer"


def get_settings_app(request: Request) -> Settings:
    settings: Settings = request.app.state.settings
    return settings


def get_jwt(request: Request) -> JWTService:
    jwt: JWTService = request.app.state.jwt
    return jwt


def get_autenticacion(
    session: Annotated[AsyncSession, Depends(get_session)],
    redis: Annotated[Redis, Depends(get_redis)],
    jwt: Annotated[JWTService, Depends(get_jwt)],
    settings: Annotated[Settings, Depends(get_settings_app)],
) -> Autenticacion:
    return Autenticacion(
        SqlCuentasRepository(session),
        UnitOfWork(session),
        jwt,
        RedisRevocacionTokens(redis),
        blacklist=settings.REFRESH_TOKEN_BLACKLIST,
    )


def get_usuarios_queries(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> SqlUsuariosQueries:
    return SqlUsuariosQueries(session)


async def current_user(
    request: Request,
    auth: Annotated[Autenticacion, Depends(get_autenticacion)],
) -> UsuarioActual:
    """JWTAuthentication + IsAuthenticated de DRF, con los mismos errores 401."""
    header = request.headers.get("authorization")
    if header is None:
        raise not_authenticated()
    partes = header.encode("latin-1").split()
    if not partes or partes[0] != AUTH_HEADER_TYPE:
        raise not_authenticated()
    if len(partes) != 2:
        raise authentication_failed(
            detail(
                Msg("Authorization header must contain two space-delimited values"),
                "bad_authorization_header",
            )
        )
    try:
        return await auth.usuario_actual(partes[1])
    except TokenError as exc:
        raise authentication_failed(
            detail(
                Msg("Given token not valid for any token type"),
                "token_not_valid",
                messages=[
                    {
                        "token_class": "AccessToken",
                        "token_type": "access",
                        "message": exc.mensaje,
                    }
                ],
            )
        ) from exc
    except ErrorAutenticacion as exc:
        raise authentication_failed(detail(exc.mensaje, exc.code)) from exc


CurrentUser = Annotated[UsuarioActual, Depends(current_user)]


def require_tarea(ctaclave: str) -> Callable[..., Awaitable[UsuarioActual]]:
    """Exige que el usuario tenga la tarea `ctaclave` con permiso en esdtarpe.

    Uso: `usuario: Annotated[UsuarioActual, Depends(require_tarea("012"))]`.
    Sin permiso responde 403 como DRF. Django hoy no exige tareas en ningún
    endpoint de la API: úsese solo donde el endpoint original lo haga.
    """

    async def dependencia(
        usuario: CurrentUser,
        queries: Annotated[SqlUsuariosQueries, Depends(get_usuarios_queries)],
        redis: Annotated[Redis, Depends(get_redis)],
        settings: Annotated[Settings, Depends(get_settings_app)],
    ) -> UsuarioActual:
        cache = RedisTareasCache(redis, settings.TAREAS_CACHE_SECONDS)
        if not await tiene_tarea(queries, cache, usuario.cusclave, ctaclave):
            raise permission_denied()
        return usuario

    return dependencia
