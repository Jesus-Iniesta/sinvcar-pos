"""Datos de lectura que devuelven las consultas del módulo usuarios."""

from dataclasses import dataclass
from datetime import datetime


@dataclass(frozen=True)
class PerfilUsuarioSistema:
    """escusuar + descripción del nivel (UsuarioSerializer de Django)."""

    cusclave: str
    cususuario: str
    cunivusu: str | None
    cusnombre: str
    cusapelli: str
    cusemail: str
    cusalmace: str
    custelef: str | None
    cusactivo: bool
    cusfecult: datetime | None
    nivel_descripcion: str | None


@dataclass(frozen=True)
class PermisoTarea:
    """esdtarpe + esctarea + escusuar (TareaPermisoSerializer de Django)."""

    id: int
    ctaclave: str
    cusclave: str
    cnuclave: str
    tppermiso: bool
    ctadescri: str
    cusnombre: str
    ctainterf: str | None
    ctacomando: str | None
    ctamodal: bool
    ctaedicio: bool
    ctaconsul: bool
