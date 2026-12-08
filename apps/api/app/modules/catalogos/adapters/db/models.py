"""Mapeo de tablas legadas del módulo catalogos (solo lectura).

Tipos y longitudes copiados de backend/apps/catalogos/models.py de sinvcar-main.
No crear ni alterar estas tablas desde aquí: el esquema lo gestiona Django.
"""

from datetime import date
from decimal import Decimal

from sqlalchemy import Boolean, Date, Numeric, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import LegacyBase


class Escclien(LegacyBase):
    """Clientes."""

    __tablename__ = "escclien"

    cclrfc: Mapped[str] = mapped_column(String(20), primary_key=True)
    cclnombre: Mapped[str] = mapped_column(String(100))
    ccldirecc: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ccltelefo: Mapped[str | None] = mapped_column(String(100), nullable=True)
    cclobserv: Mapped[str | None] = mapped_column(String(300), nullable=True)
    cclcalle: Mapped[str | None] = mapped_column(String(50), nullable=True)
    cclcoloni: Mapped[str | None] = mapped_column(String(50), nullable=True)
    cclcp: Mapped[str | None] = mapped_column(String(10), nullable=True)
    cclestado: Mapped[str | None] = mapped_column(String(30), nullable=True)
    ccllocali: Mapped[str | None] = mapped_column(String(50), nullable=True)
    cclmunici: Mapped[str | None] = mapped_column(String(50), nullable=True)
    cclnumeex: Mapped[str | None] = mapped_column(String(30), nullable=True)
    cclnumein: Mapped[str | None] = mapped_column(String(30), nullable=True)
    cclpais: Mapped[str | None] = mapped_column(String(30), nullable=True)
    cclrefere: Mapped[str | None] = mapped_column(String(100), nullable=True)
    cclemail: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ccluso: Mapped[str | None] = mapped_column(String(5), nullable=True)
    cclregfis: Mapped[str | None] = mapped_column(String(3), nullable=True)
    cclregtri: Mapped[str | None] = mapped_column(String(20), nullable=True)


class Escconce(LegacyBase):
    """Conceptos de gastos."""

    __tablename__ = "escconce"

    ccoclave: Mapped[str] = mapped_column(String(3), primary_key=True)
    ccodescri: Mapped[str] = mapped_column(String(30))
    ccotipcon: Mapped[bool] = mapped_column(Boolean)
    ccotriger: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))


class Escemple(LegacyBase):
    """Empleados."""

    __tablename__ = "escemple"

    emconsecu: Mapped[str] = mapped_column(String(7), primary_key=True)
    emalmacen: Mapped[str | None] = mapped_column(String(1), nullable=True)
    emnombre: Mapped[str] = mapped_column(String(80))
    emfeching: Mapped[date | None] = mapped_column(Date, nullable=True)
    emfechter: Mapped[date | None] = mapped_column(Date, nullable=True)
    emfechnac: Mapped[date | None] = mapped_column(Date, nullable=True)
    emdirecci: Mapped[str | None] = mapped_column(String(200), nullable=True)
    emtelefon: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ememail: Mapped[str | None] = mapped_column(String(100), nullable=True)
    empuesto: Mapped[str | None] = mapped_column(String(50), nullable=True)
    emrespons: Mapped[str | None] = mapped_column(String(200), nullable=True)
    emnomina: Mapped[bool] = mapped_column(Boolean)
    emformpag: Mapped[str | None] = mapped_column(String(2), nullable=True)
    emsueldo: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    empseudon: Mapped[str | None] = mapped_column(String(3), nullable=True)


class Escproce(LegacyBase):
    """Procesos de negocio."""

    __tablename__ = "escproce"

    cprclave: Mapped[str] = mapped_column(String(5), primary_key=True)
    cprdescri: Mapped[str] = mapped_column(String(100))
    cprobserv: Mapped[str | None] = mapped_column(String(300), nullable=True)
    cpractivo: Mapped[bool] = mapped_column(Boolean)


class Escalmtr(LegacyBase):
    """Almacenes/tipos para traspasos (managed=False en Django)."""

    __tablename__ = "escalmtr"

    catclave: Mapped[str] = mapped_column(String(1), primary_key=True)
    catdescri: Mapped[str] = mapped_column(String(30))
    catclipro: Mapped[str | None] = mapped_column(String(15), nullable=True)


class Eschacie(LegacyBase):
    """Claves de Hacienda."""

    __tablename__ = "eschacie"

    chaclave: Mapped[str] = mapped_column(String(8), primary_key=True)
    chadescri: Mapped[str] = mapped_column(String(147))
    chainivig: Mapped[date | None] = mapped_column(Date, nullable=True)
    chafinvig: Mapped[str | None] = mapped_column(String(15), nullable=True)
    chaivatra: Mapped[str | None] = mapped_column(String(25), nullable=True)
    chaieps: Mapped[str | None] = mapped_column(String(15), nullable=True)
    chacomple: Mapped[str | None] = mapped_column(String(19), nullable=True)


class Escuso(LegacyBase):
    """Usos de factura (CFDI)."""

    __tablename__ = "escuso"

    cusclave: Mapped[str] = mapped_column(String(5), primary_key=True)
    cusdescri: Mapped[str] = mapped_column(String(30))


class Escforpa(LegacyBase):
    """Formas de pago de factura (CFDI)."""

    __tablename__ = "escforpa"

    cfpclave: Mapped[str] = mapped_column(String(2), primary_key=True)
    cfpdescri: Mapped[str] = mapped_column(String(20))


class Esdgasto(LegacyBase):
    """Gastos."""

    __tablename__ = "esdgasto"

    gaconsecu: Mapped[str] = mapped_column(String(6), primary_key=True)
    gafecha: Mapped[date | None] = mapped_column(Date, nullable=True)
    gaconcept: Mapped[str | None] = mapped_column(String(3), nullable=True)
    gamontefe: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    gacantida: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    gamontche: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    ganumeche: Mapped[str | None] = mapped_column(String(30), nullable=True)
    gafolio: Mapped[str | None] = mapped_column(String(5), nullable=True)
    gadescrip: Mapped[str | None] = mapped_column(String(90), nullable=True)
    gaaplicac: Mapped[str | None] = mapped_column(String(1), nullable=True)
    gaestado: Mapped[bool] = mapped_column(Boolean)
    gaalmacen: Mapped[str | None] = mapped_column(String(1), nullable=True)
