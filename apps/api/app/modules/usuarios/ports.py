"""Puertos (interfaces) del módulo usuarios."""

from collections.abc import Sequence
from datetime import datetime
from types import TracebackType
from typing import Protocol, Self

from app.modules.usuarios.application.dto import PerfilUsuarioSistema, PermisoTarea
from app.modules.usuarios.domain.entities import CuentaDjango, UsuarioSistema


class UnidadDeTrabajo(Protocol):
    """Una transacción por caso de uso (implementada por app.core.uow.UnitOfWork)."""

    async def __aenter__(self) -> Self: ...

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        tb: TracebackType | None,
    ) -> None: ...


class CuentasRepository(Protocol):
    async def usuario_sistema_para_login(self, username: str) -> UsuarioSistema | None:
        """escusuar con `cususuario` igual sin distinguir mayúsculas (el de menor PK)."""

    async def usuario_sistema_por_username(self, username: str) -> UsuarioSistema | None:
        """escusuar con `cususuario` exactamente igual."""

    async def actualizar_cucontras(self, cusclave: str, encoded: str) -> None: ...

    async def cuenta_por_username(self, username: str) -> CuentaDjango | None: ...

    async def cuenta_por_id(self, user_id: int) -> CuentaDjango | None: ...

    async def obtener_o_crear_cuenta(
        self, username: str, usuario: UsuarioSistema, password: str, ahora: datetime
    ) -> CuentaDjango:
        """`User.objects.get_or_create(username=...)` con los defaults de Django."""

    async def sincronizar_cuenta(self, user_id: int, password: str, is_active: bool) -> None: ...

    async def actualizar_password_cuenta(self, user_id: int, encoded: str) -> None: ...

    async def asegurar_perfil(self, user_id: int, usuario: UsuarioSistema) -> None:
        """`PerfilUsuario.objects.get_or_create(user=...)` con defaults de escusuar."""

    async def registrar_last_login(self, user_id: int, ahora: datetime) -> None: ...


class UsuariosQueries(Protocol):
    async def perfil_por_username(self, username: str) -> PerfilUsuarioSistema | None: ...

    async def permisos_activos(self, cusclave: str) -> Sequence[PermisoTarea]: ...

    async def tareas_permitidas(self, cusclave: str) -> frozenset[str]: ...


class RevocacionTokens(Protocol):
    async def revocar(self, jti: str, expira: datetime) -> None: ...

    async def esta_revocado(self, jti: str) -> bool: ...


class TareasCache(Protocol):
    async def obtener(self, cusclave: str) -> frozenset[str] | None: ...

    async def guardar(self, cusclave: str, tareas: frozenset[str]) -> None: ...
