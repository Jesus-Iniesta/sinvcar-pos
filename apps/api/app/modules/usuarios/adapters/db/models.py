"""Mapeo de tablas legadas del módulo usuarios (solo lectura).

Tipos y longitudes copiados de backend/apps/usuarios/models.py de sinvcar-main.
No crear ni alterar estas tablas desde aquí: el esquema lo gestiona Django.
"""

from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import LegacyBase


class AuthUser(LegacyBase):
    """Usuario de Django (django.contrib.auth). PK entera (AutoField)."""

    __tablename__ = "auth_user"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    password: Mapped[str] = mapped_column(String(128))  # pbkdf2_sha256$iteraciones$salt$hash
    last_login: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_superuser: Mapped[bool] = mapped_column(Boolean)
    username: Mapped[str] = mapped_column(String(150), unique=True)
    first_name: Mapped[str] = mapped_column(String(150))
    last_name: Mapped[str] = mapped_column(String(150))
    email: Mapped[str] = mapped_column(String(254))
    is_staff: Mapped[bool] = mapped_column(Boolean)
    is_active: Mapped[bool] = mapped_column(Boolean)
    date_joined: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Escnivus(LegacyBase):
    """Niveles de usuario."""

    __tablename__ = "escnivus"

    cnuclave: Mapped[str] = mapped_column(String(2), primary_key=True)
    cnudescri: Mapped[str] = mapped_column(String(150))


class Escusuar(LegacyBase):
    """Usuarios del sistema (tabla propia, contraseña en cucontras)."""

    __tablename__ = "escusuar"

    cusclave: Mapped[str] = mapped_column(String(6), primary_key=True)
    cususuario: Mapped[str] = mapped_column(String(20), unique=True)
    cucontras: Mapped[str] = mapped_column(String(128))
    cunivusu: Mapped[str | None] = mapped_column(
        "cunivusu_id",
        String(2),
        ForeignKey("escnivus.cnuclave"),
        nullable=True,
    )
    cusnombre: Mapped[str] = mapped_column(String(30))
    cusapelli: Mapped[str] = mapped_column(String(40))
    cusemail: Mapped[str] = mapped_column(String(254), unique=True)
    cusalmace: Mapped[str] = mapped_column(String(1))
    custelef: Mapped[str | None] = mapped_column(String(20), nullable=True)
    cusactivo: Mapped[bool] = mapped_column(Boolean)
    cusfecing: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    cusfecult: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Esctarea(LegacyBase):
    """Tareas (permisos de negocio)."""

    __tablename__ = "esctarea"

    ctaclave: Mapped[str] = mapped_column(String(3), primary_key=True)
    ctadescri: Mapped[str] = mapped_column(String(150))
    ctainterf: Mapped[str | None] = mapped_column(String(15), nullable=True)
    ctacomando: Mapped[str | None] = mapped_column(String(50), nullable=True)
    ctaproces: Mapped[str | None] = mapped_column(Text, nullable=True)
    ctamodal: Mapped[bool] = mapped_column(Boolean)
    ctaedicio: Mapped[bool] = mapped_column(Boolean)
    ctaconsul: Mapped[bool] = mapped_column(Boolean)


class Esdtarpe(LegacyBase):
    """Permisos por tarea, nivel y usuario."""

    __tablename__ = "esdtarpe"
    __table_args__ = (UniqueConstraint("tpconstar_id", "tpconsniv_id", "tpconsusu_id"),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    tpconstar: Mapped[str] = mapped_column(
        "tpconstar_id",
        String(3),
        ForeignKey("esctarea.ctaclave"),
    )
    tpconsniv: Mapped[str] = mapped_column(
        "tpconsniv_id",
        String(2),
        ForeignKey("escnivus.cnuclave"),
    )
    tpconsusu: Mapped[str] = mapped_column(
        "tpconsusu_id",
        String(6),
        ForeignKey("escusuar.cusclave"),
    )
    tppermiso: Mapped[bool] = mapped_column(Boolean)


class PerfilUsuario(LegacyBase):
    """Perfil que extiende auth_user (OneToOne por user_id)."""

    __tablename__ = "usuarios_perfilusuario"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    user: Mapped[int] = mapped_column("user_id", Integer, ForeignKey("auth_user.id"), unique=True)
    cusclave: Mapped[str] = mapped_column(String(6), unique=True)
    cunivusu: Mapped[str | None] = mapped_column(
        "cunivusu_id",
        String(2),
        ForeignKey("escnivus.cnuclave"),
        nullable=True,
    )
    custelef: Mapped[str | None] = mapped_column(String(20), nullable=True)
    cusactivo: Mapped[bool] = mapped_column(Boolean)
    cusfecult: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
