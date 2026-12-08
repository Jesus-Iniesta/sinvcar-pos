"""Casos de uso de autenticación: login, refresh, verify y usuario actual.

Replica `CustomAuthenticationBackend` + `ModelBackend` de Django y los
serializers de SimpleJWT 5.4.0 (ver docs/adr/0003-refresh-tokens-y-blacklist.md).
"""

import asyncio
from dataclasses import dataclass, replace
from typing import Any

from app.core.i18n import Msg
from app.core.security import (
    JTI_CLAIM,
    USER_ID_CLAIM,
    JWTService,
    TokenError,
    aware_utcnow,
    check_password,
    datetime_from_epoch,
    make_password,
    verify_password,
)
from app.modules.usuarios.application.errors import (
    CredencialesInvalidas,
    CuentaInactivaParaToken,
    ErrorAutenticacion,
    TokenRevocadoEnVerify,
)
from app.modules.usuarios.domain.entities import CuentaDjango, UsuarioActual
from app.modules.usuarios.ports import CuentasRepository, RevocacionTokens, UnidadDeTrabajo


@dataclass(frozen=True)
class TokensEmitidos:
    refresh: str
    access: str


def _user_id_valido(valor: object) -> int | None:
    """Django hace `User.objects.get(id=valor)`: acepta enteros y textos numéricos."""
    if isinstance(valor, bool):
        return None
    if isinstance(valor, int):
        return valor
    if isinstance(valor, str) and valor.strip().lstrip("-").isdigit():
        return int(valor)
    return None


class Autenticacion:
    def __init__(
        self,
        cuentas: CuentasRepository,
        uow: UnidadDeTrabajo,
        jwt: JWTService,
        revocacion: RevocacionTokens,
        *,
        blacklist: bool,
    ) -> None:
        self._cuentas = cuentas
        self._uow = uow
        self._jwt = jwt
        self._revocacion = revocacion
        self._blacklist = blacklist

    # -- POST auth/token -----------------------------------------------------

    async def iniciar_sesion(self, username: str, password: str) -> TokensEmitidos:
        """TokenObtainPairView: `authenticate()` + tokens + `update_last_login`.

        Las escrituras de los backends (rehash, auth_user, perfil) se confirman
        aunque al final la cuenta resulte inactiva, como en Django (autocommit).
        """
        async with self._uow:
            cuenta = await self._backend_escusuar(username, password)
            if cuenta is None:
                cuenta = await self._backend_django(username, password)
            if cuenta is not None and cuenta.is_active:
                ahora = aware_utcnow()
                refresh = self._jwt.refresh_for_user(cuenta.id, ahora)
                access = self._jwt.access_from_refresh(refresh, ahora)
                await self._cuentas.registrar_last_login(cuenta.id, aware_utcnow())
                return TokensEmitidos(self._jwt.encode(refresh), self._jwt.encode(access))
        raise CredencialesInvalidas

    async def _backend_escusuar(self, username: str, password: str) -> CuentaDjango | None:
        """`apps.usuarios.managers.CustomAuthenticationBackend.authenticate`."""
        username = username.strip()
        if not username or password == "":
            return None

        usuario = await self._cuentas.usuario_sistema_para_login(username)
        if usuario is None or not usuario.cusactivo:
            return None

        hash_en_bd = (usuario.cucontras or "").strip()
        valida = await asyncio.to_thread(check_password, password, hash_en_bd)

        # Compatibilidad con contraseñas heredadas en texto plano.
        if not valida and hash_en_bd in {password, password.strip()}:
            hash_en_bd = await asyncio.to_thread(make_password, password)
            await self._cuentas.actualizar_cucontras(usuario.cusclave, hash_en_bd)
            valida = True

        if not valida:
            return None

        username_canonico = (usuario.cususuario or username).strip()
        cuenta = await self._cuentas.obtener_o_crear_cuenta(
            username_canonico, usuario, hash_en_bd, aware_utcnow()
        )
        if cuenta.password != hash_en_bd or cuenta.is_active != usuario.cusactivo:
            await self._cuentas.sincronizar_cuenta(cuenta.id, hash_en_bd, usuario.cusactivo)
            cuenta = replace(cuenta, password=hash_en_bd, is_active=usuario.cusactivo)

        await self._cuentas.asegurar_perfil(cuenta.id, usuario)
        return cuenta

    async def _backend_django(self, username: str, password: str) -> CuentaDjango | None:
        """`django.contrib.auth.backends.ModelBackend.authenticate` contra auth_user."""
        cuenta = await self._cuentas.cuenta_por_username(username)
        if cuenta is None:
            await asyncio.to_thread(make_password, password)  # mismo tiempo que Django
            return None
        valida, actualizar = await asyncio.to_thread(verify_password, password, cuenta.password)
        if valida and actualizar:
            nuevo = await asyncio.to_thread(make_password, password)
            await self._cuentas.actualizar_password_cuenta(cuenta.id, nuevo)
            cuenta = replace(cuenta, password=nuevo)
        return cuenta if valida and cuenta.is_active else None

    # -- POST auth/token/refresh ---------------------------------------------

    async def refrescar(self, refresh_raw: str) -> dict[str, str]:
        """TokenRefreshSerializer con ROTATE_REFRESH_TOKENS=True.

        Devuelve `{"access", "refresh"}` en ese orden. Lanza TokenError (401
        token_not_valid) o CuentaInactivaParaToken.
        """
        ahora = aware_utcnow()
        payload = self._jwt.decode(refresh_raw)
        if self._blacklist and await self._revocado(payload):
            raise TokenError(Msg("Token is blacklisted"))
        self._jwt.verify(payload, "refresh", ahora)

        valor_user_id = payload.get(USER_ID_CLAIM)
        if valor_user_id:
            user_id = _user_id_valido(valor_user_id)
            # En Django un user_id inexistente provoca un 500 (DoesNotExist sin
            # capturar); aquí se responde como cuenta no activa.
            cuenta = await self._cuentas.cuenta_por_id(user_id) if user_id is not None else None
            if cuenta is None or not cuenta.is_active:
                raise CuentaInactivaParaToken

        access = self._jwt.access_from_refresh(payload, ahora)
        rotado = self._jwt.rotate_refresh(payload, ahora)
        if self._blacklist:
            await self._revocacion.revocar(
                str(payload[JTI_CLAIM]), datetime_from_epoch(payload["exp"])
            )
        return {"access": self._jwt.encode(access), "refresh": self._jwt.encode(rotado)}

    # -- POST auth/token/verify ----------------------------------------------

    async def verificar(self, token_raw: str) -> None:
        """TokenVerifySerializer: firma, exp y jti; no comprueba el tipo."""
        payload = self._jwt.decode(token_raw)
        self._jwt.verify(payload, None, aware_utcnow())
        if self._blacklist and await self._revocado(payload):
            raise TokenRevocadoEnVerify

    async def _revocado(self, payload: dict[str, Any]) -> bool:
        jti = payload.get(JTI_CLAIM)
        return jti is not None and await self._revocacion.esta_revocado(str(jti))

    # -- usuario de la petición ----------------------------------------------

    async def usuario_actual(self, access_raw: bytes) -> UsuarioActual:
        """JWTAuthentication: valida el access token y carga el usuario.

        Lanza TokenError (para el envoltorio "Given token not valid...") o
        ErrorAutenticacion.
        """
        payload = self._jwt.decode(access_raw)
        self._jwt.verify(payload, "access", aware_utcnow())

        if USER_ID_CLAIM not in payload:
            raise ErrorAutenticacion(
                Msg("Token contained no recognizable user identification"), "token_not_valid"
            )
        user_id = _user_id_valido(payload[USER_ID_CLAIM])
        cuenta = await self._cuentas.cuenta_por_id(user_id) if user_id is not None else None
        if cuenta is None:
            raise ErrorAutenticacion(Msg("User not found"), "user_not_found")
        if not cuenta.is_active:
            raise ErrorAutenticacion(Msg("User is inactive"), "user_inactive")

        sistema = await self._cuentas.usuario_sistema_por_username(cuenta.username)
        return UsuarioActual(cuenta=cuenta, sistema=sistema)
