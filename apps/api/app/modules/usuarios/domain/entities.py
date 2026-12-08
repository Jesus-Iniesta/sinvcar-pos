"""Entidades del módulo usuarios (sin dependencias de FastAPI ni SQLAlchemy)."""

from dataclasses import dataclass
from datetime import datetime

# Usuario especial que guarda las plantillas de permisos por nivel en esdtarpe.
CUSCLAVE_PLANTILLA = "000000"


@dataclass(frozen=True)
class CuentaDjango:
    """Fila de auth_user: identidad que viaja en el JWT (`user_id`)."""

    id: int
    username: str
    password: str
    is_active: bool


@dataclass(frozen=True)
class UsuarioSistema:
    """Fila de escusuar: fuente real de usuarios, niveles y almacén."""

    cusclave: str
    cususuario: str
    cucontras: str
    cunivusu: str | None
    cusnombre: str
    cusapelli: str
    cusemail: str
    cusalmace: str
    custelef: str | None
    cusactivo: bool
    cusfecult: datetime | None


@dataclass(frozen=True)
class UsuarioActual:
    """Usuario autenticado de la petición.

    `sistema` es None si la cuenta de Django no tiene fila en escusuar (p. ej. un
    superusuario creado con createsuperuser).
    """

    cuenta: CuentaDjango
    sistema: UsuarioSistema | None

    @property
    def cusclave(self) -> str | None:
        return self.sistema.cusclave if self.sistema else None

    @property
    def nivel(self) -> str | None:
        return self.sistema.cunivusu if self.sistema else None

    @property
    def almacen(self) -> str | None:
        return self.sistema.cusalmace if self.sistema else None
