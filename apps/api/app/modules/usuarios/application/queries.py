"""Consultas de lectura del módulo usuarios."""

from collections.abc import Sequence

from app.modules.usuarios.application.dto import PerfilUsuarioSistema, PermisoTarea
from app.modules.usuarios.application.errors import UsuarioNoEncontrado
from app.modules.usuarios.ports import TareasCache, UsuariosQueries


async def perfil_actual(queries: UsuariosQueries, username: str) -> PerfilUsuarioSistema:
    """UsuarioViewSet.me: escusuar con `cususuario == request.user.username`."""
    perfil = await queries.perfil_por_username(username)
    if perfil is None:
        raise UsuarioNoEncontrado
    return perfil


async def mis_tareas(queries: UsuariosQueries, cusclave: str | None) -> Sequence[PermisoTarea]:
    """TareaPermisoViewSet.mis_tareas: permisos con `tppermiso=True` del usuario."""
    if cusclave is None:
        raise UsuarioNoEncontrado
    return await queries.permisos_activos(cusclave)


async def tiene_tarea(
    queries: UsuariosQueries, cache: TareasCache, cusclave: str | None, ctaclave: str
) -> bool:
    """Permiso de negocio: misma regla que `mis_tareas` (por usuario, no por nivel).

    Un usuario sin fila en escusuar no tiene tareas (como `get_tareas` en Django).
    El resultado se cachea por usuario; los cambios hechos desde Django tardan
    como máximo TAREAS_CACHE_SECONDS en verse.
    """
    if cusclave is None:
        return False
    tareas = await cache.obtener(cusclave)
    if tareas is None:
        tareas = await queries.tareas_permitidas(cusclave)
        await cache.guardar(cusclave, tareas)
    return ctaclave in tareas
