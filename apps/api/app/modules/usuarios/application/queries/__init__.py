"""Consultas de lectura del módulo usuarios (paquete).

Re-exporta las funciones de los submódulos para mantener compatibilidad
con `from app.modules.usuarios.application import queries`.
"""

from app.modules.usuarios.application.queries.niveles import (
    contar_niveles,
    listar_niveles,
    obtener_nivel,
)
from app.modules.usuarios.application.queries.perfiles import (
    contar_perfiles,
    listar_perfiles,
)
from app.modules.usuarios.application.queries.tareas import (
    contar_tareas,
    listar_tareas,
    obtener_tarea,
)
from app.modules.usuarios.application.queries.tarpe import (
    contar_tareas_permisos,
    listar_tareas_permisos,
    mis_tareas_query,
    niveles_por_tarea_query,
    obtener_plantilla_query,
    tiene_tarea,
    usuarios_por_tarea_query,
)
from app.modules.usuarios.application.queries.usuarios import (
    contar_usuarios,
    listar_usuarios,
    obtener_usuario,
    perfil_actual,
    usuarios_activos,
)

__all__ = [
    "contar_niveles",
    "contar_perfiles",
    "contar_tareas",
    "contar_tareas_permisos",
    "contar_usuarios",
    "listar_niveles",
    "listar_perfiles",
    "listar_tareas",
    "listar_tareas_permisos",
    "listar_usuarios",
    "mis_tareas_query",
    "niveles_por_tarea_query",
    "obtener_nivel",
    "obtener_plantilla_query",
    "obtener_tarea",
    "obtener_usuario",
    "perfil_actual",
    "tiene_tarea",
    "usuarios_activos",
    "usuarios_por_tarea_query",
]
