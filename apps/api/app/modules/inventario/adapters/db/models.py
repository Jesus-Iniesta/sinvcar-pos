"""Mapeo de tablas legadas del módulo inventario (solo lectura).

Tipos y longitudes copiados de backend/apps/inventario/models.py de sinvcar-main.
No crear ni alterar estas tablas desde aquí: el esquema lo gestiona Django.
"""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import LegacyBase


class Escmarca(LegacyBase):
    """Marcas."""

    __tablename__ = "escmarca"

    cmaclave: Mapped[str] = mapped_column(String(3), primary_key=True)
    cmadescri: Mapped[str] = mapped_column(String(30))


class Escunime(LegacyBase):
    """Unidades de medida."""

    __tablename__ = "escunime"

    cumclave: Mapped[str] = mapped_column(String(2), primary_key=True)
    cumdescri: Mapped[str] = mapped_column(String(10))
    cumentero: Mapped[bool] = mapped_column(Boolean)


class Escartic(LegacyBase):
    """Artículos."""

    __tablename__ = "escartic"

    carclave: Mapped[str] = mapped_column(String(20), primary_key=True)
    cardescri: Mapped[str] = mapped_column(String(70))
    carcodbar: Mapped[str | None] = mapped_column(String(20), nullable=True)
    carmarca: Mapped[str] = mapped_column(String(3), ForeignKey("escmarca.cmaclave"))
    carjiro: Mapped[str | None] = mapped_column(String(35), nullable=True)
    cariva: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    carunimed: Mapped[str] = mapped_column(String(2), ForeignKey("escunime.cumclave"))
    carfiltr1: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    carfiltr2: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    # clave de eschacie (módulo catalogos)
    carclahac: Mapped[str | None] = mapped_column(
        String(8),
        nullable=True,
    )
    cardolar: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    cartipo: Mapped[str | None] = mapped_column(String(35), nullable=True)
    carcospro: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1"))
    carultcos: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1"))
    carsituac: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    cartriger: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    carultido: Mapped[str] = mapped_column(String(15), server_default=text("''"))
    carproces: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    carindexp: Mapped[Decimal] = mapped_column(Numeric(6, 3), server_default=text("1"))
    carescind: Mapped[bool] = mapped_column(Boolean)


class Esdartal(LegacyBase):
    """Artículos por almacén (existencias, costos y precios)."""

    __tablename__ = "esdartal"
    __table_args__ = (UniqueConstraint("aaalmacen", "aaarticul"),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    aaalmacen: Mapped[str] = mapped_column(String(1))
    aaarticul: Mapped[str] = mapped_column(String(20), ForeignKey("escartic.carclave"))
    aacostpro: Mapped[Decimal] = mapped_column(Numeric(11, 3), server_default=text("1"))
    aaulticos: Mapped[Decimal] = mapped_column(Numeric(11, 3), server_default=text("1"))
    aatriger: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    aaultidoc: Mapped[str] = mapped_column(String(15), server_default=text("''"))
    aainditie: Mapped[Decimal] = mapped_column(Numeric(6, 3), server_default=text("1"))
    aainventa: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    aaestock: Mapped[Decimal | None] = mapped_column(Numeric(8, 2), nullable=True)
    aasituaci: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    aacancomc: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    aacancoms: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    aacanvenc: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    aacanvens: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    aacostfle: Mapped[Decimal | None] = mapped_column(Numeric(12, 2), nullable=True)
    aaproceso: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    aautilida: Mapped[Decimal | None] = mapped_column(Numeric(14, 2), nullable=True)
    aaperdida: Mapped[Decimal | None] = mapped_column(Numeric(14, 2), nullable=True)
    aaactivo: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    aaubicaci: Mapped[str | None] = mapped_column(String(20), nullable=True)
    aaprecio1: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aaprecio2: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aaprecio3: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aaprecio4: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aaprecio5: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aaprecio6: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aaprecio7: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aaprecio8: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aaprecio9: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aapreci10: Mapped[Decimal | None] = mapped_column(Numeric(10, 2), nullable=True)
    aagananc1: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aagananc2: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aagananc3: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aagananc4: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aagananc5: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aagananc6: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aagananc7: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aagananc8: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aagananc9: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aaganan10: Mapped[Decimal] = mapped_column(Numeric(10, 3), server_default=text("1.001"))
    aaescala1: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescala2: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescala3: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescala4: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescala5: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescala6: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescala7: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescala8: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescala9: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aaescal10: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    aamonpre1: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpre2: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpre3: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpre4: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpre5: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpre6: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpre7: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpre8: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpre9: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aamonpr10: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    aaobserva: Mapped[str | None] = mapped_column(Text, nullable=True)
    aaindiexp: Mapped[Decimal] = mapped_column(Numeric(6, 3), server_default=text("1"))


class Estrol(LegacyBase):
    """Rol del servidor (tabla de una sola fila, id = 1)."""

    __tablename__ = "estrol"

    id: Mapped[int] = mapped_column(SmallInteger, primary_key=True)
    rorolserv: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    roalmamas: Mapped[str | None] = mapped_column(String(1), nullable=True)


class Estparam(LegacyBase):
    """Parámetros generales."""

    __tablename__ = "estparam"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    paiva: Mapped[Decimal] = mapped_column(Numeric(5, 1))
    paalmacen: Mapped[str] = mapped_column(String(1))
    papuntven: Mapped[str] = mapped_column(String(1))
    parfc: Mapped[str] = mapped_column(String(20))
    panombre: Mapped[str] = mapped_column(String(70))
    parazosoc: Mapped[str | None] = mapped_column(String(70), nullable=True)
    padirecci: Mapped[str | None] = mapped_column(String(100), nullable=True)
    # FileField de Django: ruta relativa
    paimagen: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )
    paticket: Mapped[str | None] = mapped_column(String(10), nullable=True)
    patiqudes: Mapped[str | None] = mapped_column(Text, nullable=True)
    pafechcor: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    pamontini: Mapped[Decimal | None] = mapped_column(Numeric(14, 2), nullable=True)
    pausb: Mapped[str | None] = mapped_column(String(10), nullable=True)
    pafactura: Mapped[str | None] = mapped_column(String(8), nullable=True)
    patamatiq: Mapped[int | None] = mapped_column(Integer, nullable=True)
    paservcli: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    pafesvear: Mapped[date | None] = mapped_column(Date, nullable=True)
    patiqupie: Mapped[str | None] = mapped_column(Text, nullable=True)
    papaswfac: Mapped[str | None] = mapped_column(String(128), nullable=True)
    pafechape: Mapped[date | None] = mapped_column(Date, nullable=True)
    pafechinv: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Esdplaes(LegacyBase):
    """Plantilla por almacén (rol nube/local, ganancias, escalas)."""

    __tablename__ = "esdplaes"

    pealmacen: Mapped[str] = mapped_column(String(1), primary_key=True)
    # CONCENTRADO | DESCONCENTRADO
    peaplinub: Mapped[str | None] = mapped_column(
        String(14),
        nullable=True,
    )
    pemastnub: Mapped[str | None] = mapped_column(String(1), nullable=True)
    pemastloc: Mapped[str | None] = mapped_column(String(1), nullable=True)
    pealmaser: Mapped[bool] = mapped_column(Boolean)
    petriger: Mapped[bool] = mapped_column(Boolean, server_default=text("true"))
    peestado: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    pefechmod: Mapped[date | None] = mapped_column(Date, nullable=True)
    pegananc1: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    pegananc2: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    pegananc3: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    pegananc4: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    pegananc5: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    pegananc6: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    pegananc7: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    pegananc8: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    pegananc9: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    peganan10: Mapped[Decimal | None] = mapped_column(Numeric(10, 3), nullable=True)
    peescala1: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescala2: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescala3: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescala4: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescala5: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescala6: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescala7: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescala8: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescala9: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    peescal10: Mapped[Decimal | None] = mapped_column(Numeric(13, 3), nullable=True)
    pemonpre1: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpre2: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpre3: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpre4: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpre5: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpre6: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpre7: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpre8: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpre9: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    pemonpr10: Mapped[Decimal | None] = mapped_column(Numeric(8, 3), nullable=True)
    peindiexp: Mapped[Decimal] = mapped_column(Numeric(6, 3), server_default=text("1"))


class Estinven(LegacyBase):
    """Encabezado de inventario físico (columnas en MAYÚSCULAS)."""

    __tablename__ = "estinven"

    inconsecu: Mapped[str] = mapped_column("INCONSECU", String(7), primary_key=True)
    ina: Mapped[bool] = mapped_column("INA", Boolean, server_default=text("false"))
    inb: Mapped[bool] = mapped_column("INB", Boolean, server_default=text("false"))
    inc: Mapped[bool] = mapped_column("INC", Boolean, server_default=text("false"))
    ind: Mapped[bool] = mapped_column("IND", Boolean, server_default=text("false"))
    infechini: Mapped[datetime | None] = mapped_column(
        "INFECHINI",
        DateTime(timezone=True),
        nullable=True,
    )
    infechter: Mapped[datetime | None] = mapped_column(
        "INFECHTER",
        DateTime(timezone=True),
        nullable=True,
    )
    inestado: Mapped[bool] = mapped_column("INESTADO", Boolean, server_default=text("false"))
    inperdida: Mapped[Decimal | None] = mapped_column("INPERDIDA", Numeric(12, 2), nullable=True)
    ingananci: Mapped[Decimal | None] = mapped_column("INGANANCI", Numeric(12, 2), nullable=True)
    inrespons: Mapped[str | None] = mapped_column("INRESPONS", String(60), nullable=True)
    inconfigu: Mapped[bool] = mapped_column("INCONFIGU", Boolean, server_default=text("false"))


class Esdinven(LegacyBase):
    """Detalle de inventario físico (PK compuesta, columnas en MAYÚSCULAS)."""

    __tablename__ = "esdinven"

    inconsinv: Mapped[str] = mapped_column(
        "INCONSINV",
        String(7),
        ForeignKey("estinven.INCONSECU"),
        primary_key=True,
    )
    infechhor: Mapped[datetime] = mapped_column(
        "INFECHHOR",
        DateTime(timezone=True),
        primary_key=True,
    )
    inarticul: Mapped[str] = mapped_column("INARTICUL", String(20), primary_key=True)
    ininvea: Mapped[Decimal | None] = mapped_column("ININVEA", Numeric(10, 3), nullable=True)
    ininveb: Mapped[Decimal | None] = mapped_column("ININVEB", Numeric(10, 3), nullable=True)
    ininvec: Mapped[Decimal | None] = mapped_column("ININVEC", Numeric(10, 3), nullable=True)
    ininved: Mapped[Decimal | None] = mapped_column("ININVED", Numeric(10, 3), nullable=True)
    incostina: Mapped[Decimal | None] = mapped_column("INCOSTINA", Numeric(10, 2), nullable=True)
    incostinb: Mapped[Decimal | None] = mapped_column("INCOSTINB", Numeric(10, 2), nullable=True)
    incostinc: Mapped[Decimal | None] = mapped_column("INCOSTINC", Numeric(10, 2), nullable=True)
    incostind: Mapped[Decimal | None] = mapped_column("INCOSTIND", Numeric(10, 2), nullable=True)
    inresulta: Mapped[str | None] = mapped_column("INRESULTA", String(1), nullable=True)
    inestado: Mapped[bool] = mapped_column("INESTADO", Boolean, server_default=text("false"))
    inobserva: Mapped[str | None] = mapped_column("INOBSERVA", Text, nullable=True)
    incantida: Mapped[Decimal | None] = mapped_column("INCANTIDA", Numeric(10, 2), nullable=True)
    infechcom: Mapped[date | None] = mapped_column("INFECHCOM", Date, nullable=True)
    indescri: Mapped[str | None] = mapped_column("INDESCRI", String(150), nullable=True)
