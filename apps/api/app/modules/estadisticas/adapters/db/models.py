"""Mapeo de tablas legadas del módulo estadisticas (solo lectura).

Tipos y longitudes copiados de backend/apps/estadisticas/models.py de sinvcar-main.
No crear ni alterar estas tablas desde aquí: el esquema lo gestiona Django.
"""

from datetime import date
from decimal import Decimal

from sqlalchemy import Boolean, Date, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import LegacyBase


class Estestve(LegacyBase):
    """Encabezado de estadística de ventas."""

    __tablename__ = "estestve"

    evconsecu: Mapped[str] = mapped_column(String(8), primary_key=True)
    evestado: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    evfechini: Mapped[date | None] = mapped_column(Date, nullable=True)
    evfechfin: Mapped[date | None] = mapped_column(Date, nullable=True)
    evtipoest: Mapped[str | None] = mapped_column(String(10), nullable=True)
    evcondici: Mapped[str | None] = mapped_column(Text, nullable=True)
    evtotaven: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotacos: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotaper: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotaipe: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotaiga: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtocankg: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtocanpz: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti01: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr01: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco01: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti02: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr02: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco02: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti03: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr03: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco03: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti04: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr04: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco04: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti05: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr05: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco05: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti06: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr06: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco06: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti07: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr07: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco07: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti08: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr08: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco08: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti09: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr09: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco09: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti10: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr10: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco10: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evcanti11: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotpr11: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    evtotco11: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)


class Esdevear(LegacyBase):
    """Detalle de estadística de ventas (PK compuesta)."""

    __tablename__ = "esdevear"

    eaconsest: Mapped[str] = mapped_column(
        String(8),
        ForeignKey("estestve.evconsecu"),
        primary_key=True,
    )
    eadescri: Mapped[str] = mapped_column(String(20), primary_key=True)
    eaarticul: Mapped[str] = mapped_column(String(10), primary_key=True)
    eaunidmed: Mapped[str | None] = mapped_column(String(5), nullable=True)
    eacanttot: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotaven: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotacos: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotaper: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotaipe: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotaiga: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti01: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr01: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco01: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti02: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr02: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco02: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti03: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr03: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco03: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti04: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr04: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco04: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti05: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr05: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco05: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti06: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr06: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco06: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti07: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr07: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco07: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti08: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr08: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco08: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti09: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr09: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco09: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti10: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr10: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco10: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eacanti11: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotpr11: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    eatotco11: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
