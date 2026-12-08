"""Mapeo de tablas legadas del módulo proveedores (solo lectura).

Tipos y longitudes copiados de backend/apps/proveedores/models.py de sinvcar-main.
No crear ni alterar estas tablas desde aquí: el esquema lo gestiona Django.
"""

from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import LegacyBase


class Escprove(LegacyBase):
    """Proveedores."""

    __tablename__ = "escprove"

    cprclave: Mapped[str] = mapped_column(String(15), primary_key=True)
    cprnombre: Mapped[str] = mapped_column(String(100))
    cprrfc: Mapped[str | None] = mapped_column(String(15), nullable=True)
    cprdirecc: Mapped[str | None] = mapped_column(String(200), nullable=True)
    cprtelefo: Mapped[str | None] = mapped_column(String(15), nullable=True)
    cpremail: Mapped[str | None] = mapped_column(String(100), nullable=True)
    cprbanco: Mapped[str | None] = mapped_column(String(25), nullable=True)
    cprclabe: Mapped[str | None] = mapped_column(String(18), nullable=True)
    cprcuenta: Mapped[str | None] = mapped_column(String(20), nullable=True)
    cprobserv: Mapped[str | None] = mapped_column(String(200), nullable=True)
    cprclave1: Mapped[str | None] = mapped_column(String(15), nullable=True)
