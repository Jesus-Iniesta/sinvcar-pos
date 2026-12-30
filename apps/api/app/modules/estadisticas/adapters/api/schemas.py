"""Esquemas de salida para estadísticas de ventas."""

import json
from typing import Any

from pydantic import BaseModel

from app.shared.formatos import decimal_drf, fecha_drf


class EstadisticaListOut(BaseModel):
    """EstEstveListSerializer (estestve)."""

    evconsecu: str
    evestado: bool | None
    evfechini: str | None
    evfechfin: str | None
    evtipoest: str | None
    evtotaven: str | None
    evtotacos: str | None
    evtotaper: str | None
    evtotaipe: str | None
    evtotaiga: str | None
    evtocankg: str | None
    evtocanpz: str | None

    @classmethod
    def desde(cls, f: Any) -> "EstadisticaListOut":
        return cls(
            evconsecu=f.evconsecu,
            evestado=f.evestado,
            evfechini=fecha_drf(f.evfechini),
            evfechfin=fecha_drf(f.evfechfin),
            evtipoest=f.evtipoest,
            evtotaven=decimal_drf(f.evtotaven),
            evtotacos=decimal_drf(f.evtotacos),
            evtotaper=decimal_drf(f.evtotaper),
            evtotaipe=decimal_drf(f.evtotaipe),
            evtotaiga=decimal_drf(f.evtotaiga),
            evtocankg=decimal_drf(f.evtocankg),
            evtocanpz=decimal_drf(f.evtocanpz),
        )


class EstadisticaOut(BaseModel):
    """EstEstveSerializer (estestve, campos completos)."""

    evconsecu: str
    evestado: bool | None
    evfechini: str | None
    evfechfin: str | None
    evtipoest: str | None
    evcondici: str | None
    evtotaven: str | None
    evtotacos: str | None
    evtotaper: str | None
    evtotaipe: str | None
    evtotaiga: str | None
    evtocankg: str | None
    evtocanpz: str | None
    evcanti01: str | None
    evtotpr01: str | None
    evtotco01: str | None
    evcanti02: str | None
    evtotpr02: str | None
    evtotco02: str | None
    evcanti03: str | None
    evtotpr03: str | None
    evtotco03: str | None
    evcanti04: str | None
    evtotpr04: str | None
    evtotco04: str | None
    evcanti05: str | None
    evtotpr05: str | None
    evtotco05: str | None
    evcanti06: str | None
    evtotpr06: str | None
    evtotco06: str | None
    evcanti07: str | None
    evtotpr07: str | None
    evtotco07: str | None
    evcanti08: str | None
    evtotpr08: str | None
    evtotco08: str | None
    evcanti09: str | None
    evtotpr09: str | None
    evtotco09: str | None
    evcanti10: str | None
    evtotpr10: str | None
    evtotco10: str | None
    evcanti11: str | None
    evtotpr11: str | None
    evtotco11: str | None

    @classmethod
    def desde(cls, f: Any) -> "EstadisticaOut":
        return cls(
            evconsecu=f.evconsecu,
            evestado=f.evestado,
            evfechini=fecha_drf(f.evfechini),
            evfechfin=fecha_drf(f.evfechfin),
            evtipoest=f.evtipoest,
            evcondici=f.evcondici,
            evtotaven=decimal_drf(f.evtotaven),
            evtotacos=decimal_drf(f.evtotacos),
            evtotaper=decimal_drf(f.evtotaper),
            evtotaipe=decimal_drf(f.evtotaipe),
            evtotaiga=decimal_drf(f.evtotaiga),
            evtocankg=decimal_drf(f.evtocankg),
            evtocanpz=decimal_drf(f.evtocanpz),
            evcanti01=decimal_drf(f.evcanti01),
            evtotpr01=decimal_drf(f.evtotpr01),
            evtotco01=decimal_drf(f.evtotco01),
            evcanti02=decimal_drf(f.evcanti02),
            evtotpr02=decimal_drf(f.evtotpr02),
            evtotco02=decimal_drf(f.evtotco02),
            evcanti03=decimal_drf(f.evcanti03),
            evtotpr03=decimal_drf(f.evtotpr03),
            evtotco03=decimal_drf(f.evtotco03),
            evcanti04=decimal_drf(f.evcanti04),
            evtotpr04=decimal_drf(f.evtotpr04),
            evtotco04=decimal_drf(f.evtotco04),
            evcanti05=decimal_drf(f.evcanti05),
            evtotpr05=decimal_drf(f.evtotpr05),
            evtotco05=decimal_drf(f.evtotco05),
            evcanti06=decimal_drf(f.evcanti06),
            evtotpr06=decimal_drf(f.evtotpr06),
            evtotco06=decimal_drf(f.evtotco06),
            evcanti07=decimal_drf(f.evcanti07),
            evtotpr07=decimal_drf(f.evtotpr07),
            evtotco07=decimal_drf(f.evtotco07),
            evcanti08=decimal_drf(f.evcanti08),
            evtotpr08=decimal_drf(f.evtotpr08),
            evtotco08=decimal_drf(f.evtotco08),
            evcanti09=decimal_drf(f.evcanti09),
            evtotpr09=decimal_drf(f.evtotpr09),
            evtotco09=decimal_drf(f.evtotco09),
            evcanti10=decimal_drf(f.evcanti10),
            evtotpr10=decimal_drf(f.evtotpr10),
            evtotco10=decimal_drf(f.evtotco10),
            evcanti11=decimal_drf(f.evcanti11),
            evtotpr11=decimal_drf(f.evtotpr11),
            evtotco11=decimal_drf(f.evtotco11),
        )


class DetalleEstadisticaOut(BaseModel):
    """EsdVeearSerializer (esdevear, PK compuesta)."""

    pk: str
    eadescri: str
    eaarticul: str
    eaunidmed: str | None
    eacanttot: str | None
    eatotaven: str | None
    eatotacos: str | None
    eatotaper: str | None
    eatotaipe: str | None
    eatotaiga: str | None
    eacanti01: str | None
    eatotpr01: str | None
    eatotco01: str | None
    eacanti02: str | None
    eatotpr02: str | None
    eatotco02: str | None
    eacanti03: str | None
    eatotpr03: str | None
    eatotco03: str | None
    eacanti04: str | None
    eatotpr04: str | None
    eatotco04: str | None
    eacanti05: str | None
    eatotpr05: str | None
    eatotco05: str | None
    eacanti06: str | None
    eatotpr06: str | None
    eatotco06: str | None
    eacanti07: str | None
    eatotpr07: str | None
    eatotco07: str | None
    eacanti08: str | None
    eatotpr08: str | None
    eatotco08: str | None
    eacanti09: str | None
    eatotpr09: str | None
    eatotco09: str | None
    eacanti10: str | None
    eatotpr10: str | None
    eatotco10: str | None
    eacanti11: str | None
    eatotpr11: str | None
    eatotco11: str | None
    eaconsest: str

    @classmethod
    def desde(cls, d: Any) -> "DetalleEstadisticaOut":
        return cls(
            pk=json.dumps(
                [d.eaconsest, d.eadescri, d.eaarticul],
                ensure_ascii=False,
            ),
            eadescri=d.eadescri,
            eaarticul=d.eaarticul,
            eaunidmed=d.eaunidmed,
            eacanttot=decimal_drf(d.eacanttot),
            eatotaven=decimal_drf(d.eatotaven),
            eatotacos=decimal_drf(d.eatotacos),
            eatotaper=decimal_drf(d.eatotaper),
            eatotaipe=decimal_drf(d.eatotaipe),
            eatotaiga=decimal_drf(d.eatotaiga),
            eacanti01=decimal_drf(d.eacanti01),
            eatotpr01=decimal_drf(d.eatotpr01),
            eatotco01=decimal_drf(d.eatotco01),
            eacanti02=decimal_drf(d.eacanti02),
            eatotpr02=decimal_drf(d.eatotpr02),
            eatotco02=decimal_drf(d.eatotco02),
            eacanti03=decimal_drf(d.eacanti03),
            eatotpr03=decimal_drf(d.eatotpr03),
            eatotco03=decimal_drf(d.eatotco03),
            eacanti04=decimal_drf(d.eacanti04),
            eatotpr04=decimal_drf(d.eatotpr04),
            eatotco04=decimal_drf(d.eatotco04),
            eacanti05=decimal_drf(d.eacanti05),
            eatotpr05=decimal_drf(d.eatotpr05),
            eatotco05=decimal_drf(d.eatotco05),
            eacanti06=decimal_drf(d.eacanti06),
            eatotpr06=decimal_drf(d.eatotpr06),
            eatotco06=decimal_drf(d.eatotco06),
            eacanti07=decimal_drf(d.eacanti07),
            eatotpr07=decimal_drf(d.eatotpr07),
            eatotco07=decimal_drf(d.eatotco07),
            eacanti08=decimal_drf(d.eacanti08),
            eatotpr08=decimal_drf(d.eatotpr08),
            eatotco08=decimal_drf(d.eatotco08),
            eacanti09=decimal_drf(d.eacanti09),
            eatotpr09=decimal_drf(d.eatotpr09),
            eatotco09=decimal_drf(d.eatotco09),
            eacanti10=decimal_drf(d.eacanti10),
            eatotpr10=decimal_drf(d.eatotpr10),
            eatotco10=decimal_drf(d.eatotco10),
            eacanti11=decimal_drf(d.eacanti11),
            eatotpr11=decimal_drf(d.eatotpr11),
            eatotco11=decimal_drf(d.eatotco11),
            eaconsest=d.eaconsest,
        )
