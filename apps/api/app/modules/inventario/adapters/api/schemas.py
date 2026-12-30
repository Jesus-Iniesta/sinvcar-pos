"""Esquemas de salida con los mismos nombres y orden de campos que Django."""

import json
from typing import Any
from urllib.parse import quote, urljoin

from pydantic import BaseModel

from app.shared.formatos import decimal_drf, fecha_drf, fecha_hora_drf

# ============================================================================
# Catálogos simples
# ============================================================================


class MarcaOut(BaseModel):
    """MarcaSerializer (escmarca)."""

    cmaclave: str
    cmadescri: str

    @classmethod
    def desde(cls, p: Any) -> "MarcaOut":
        return cls(cmaclave=p.cmaclave, cmadescri=p.cmadescri)


class UnidadMedidaOut(BaseModel):
    """UnidadMedidaSerializer (escunime)."""

    cumclave: str
    cumdescri: str
    cumentero: bool

    @classmethod
    def desde(cls, p: Any) -> "UnidadMedidaOut":
        return cls(cumclave=p.cumclave, cumdescri=p.cumdescri, cumentero=p.cumentero)


class HaciendaOut(BaseModel):
    """HaciendaSerializer (eschacie)."""

    chaclave: str
    chadescri: str
    chainivig: str | None
    chafinvig: str | None
    chaivatra: str | None
    chaieps: str | None
    chacomple: str | None

    @classmethod
    def desde(cls, p: Any) -> "HaciendaOut":
        return cls(
            chaclave=p.chaclave,
            chadescri=p.chadescri,
            chainivig=fecha_drf(p.chainivig),
            chafinvig=p.chafinvig,
            chaivatra=p.chaivatra,
            chaieps=p.chaieps,
            chacomple=p.chacomple,
        )


class ParametrosOut(BaseModel):
    """ParametrosSerializer (estparam)."""

    id: int
    paiva: str
    paalmacen: str
    papuntven: str
    parfc: str
    panombre: str
    parazosoc: str | None
    padirecci: str | None
    paimagen: str | None
    paticket: str | None
    patiqudes: str | None
    pafechcor: str | None
    pamontini: str | None
    pausb: str | None
    pafactura: str | None
    patamatiq: int | None
    paservcli: bool | None
    pafesvear: str | None
    patiqupie: str | None
    papaswfac: str | None
    pafechape: str | None
    pafechinv: str | None

    @classmethod
    def desde(cls, p: Any, base_url: str) -> "ParametrosOut":
        return cls(
            id=p.id,
            paiva=decimal_drf(p.paiva) or "",
            paalmacen=p.paalmacen,
            papuntven=p.papuntven,
            parfc=p.parfc,
            panombre=p.panombre,
            parazosoc=p.parazosoc,
            padirecci=p.padirecci,
            paimagen=_url_archivo(p.paimagen, base_url),
            paticket=p.paticket,
            patiqudes=p.patiqudes,
            pafechcor=fecha_hora_drf(p.pafechcor),
            pamontini=decimal_drf(p.pamontini),
            pausb=p.pausb,
            pafactura=p.pafactura,
            patamatiq=p.patamatiq,
            paservcli=p.paservcli,
            pafesvear=fecha_drf(p.pafesvear),
            patiqupie=p.patiqupie,
            papaswfac=p.papaswfac,
            pafechape=fecha_drf(p.pafechape),
            pafechinv=fecha_hora_drf(p.pafechinv),
        )


def _url_archivo(valor: str | None, base_url: str) -> str | None:
    if not valor:
        return None
    ruta = quote(str(valor).replace("\\", "/"), safe="/~!*()'").lstrip("/")
    return urljoin(base_url, f"/media/{ruta}")


# ============================================================================
# Artículos (escartic)
# ============================================================================


class ArticuloListOut(BaseModel):
    """ArticuloListSerializer (escartic)."""

    carclave: str
    cardescri: str
    carcodbar: str | None
    carmarca: str
    marca_nombre: str
    unidad_nombre: str
    carjiro: str | None
    cariva: str | None
    carunimed: str
    carfiltr1: bool | None
    carfiltr2: bool | None
    cardolar: bool | None
    cartipo: str | None
    carultcos: str
    carclahac: str | None

    @classmethod
    def desde(cls, row: Any) -> "ArticuloListOut":
        p, marca_nombre, unidad_nombre = row
        return cls(
            carclave=p.carclave,
            cardescri=p.cardescri,
            carcodbar=p.carcodbar,
            carmarca=p.carmarca,
            marca_nombre=marca_nombre,
            unidad_nombre=unidad_nombre,
            carjiro=p.carjiro,
            cariva=decimal_drf(p.cariva),
            carunimed=p.carunimed,
            carfiltr1=p.carfiltr1,
            carfiltr2=p.carfiltr2,
            cardolar=p.cardolar,
            cartipo=p.cartipo,
            carultcos=decimal_drf(p.carultcos) or "",
            carclahac=p.carclahac,
        )


class ArticuloOut(BaseModel):
    """ArticuloSerializer (escartic)."""

    carclave: str
    marca_nombre: str
    unidad_nombre: str
    cardescri: str
    carcodbar: str | None
    carjiro: str | None
    cariva: str | None
    carfiltr1: bool | None
    carfiltr2: bool | None
    cardolar: bool | None
    cartipo: str | None
    carcospro: str
    carultcos: str
    carsituac: bool
    cartriger: bool
    carultido: str
    carproces: bool
    carindexp: str
    carescind: bool
    carmarca: str
    carunimed: str
    carclahac: str | None

    @classmethod
    def desde(cls, row: Any) -> "ArticuloOut":
        p, marca_nombre, unidad_nombre = row
        return cls(
            carclave=p.carclave,
            marca_nombre=marca_nombre,
            unidad_nombre=unidad_nombre,
            cardescri=p.cardescri,
            carcodbar=p.carcodbar,
            carjiro=p.carjiro,
            cariva=decimal_drf(p.cariva),
            carfiltr1=p.carfiltr1,
            carfiltr2=p.carfiltr2,
            cardolar=p.cardolar,
            cartipo=p.cartipo,
            carcospro=decimal_drf(p.carcospro) or "",
            carultcos=decimal_drf(p.carultcos) or "",
            carsituac=p.carsituac,
            cartriger=p.cartriger,
            carultido=p.carultido,
            carproces=p.carproces,
            carindexp=decimal_drf(p.carindexp) or "",
            carescind=p.carescind,
            carmarca=p.carmarca,
            carunimed=p.carunimed,
            carclahac=p.carclahac,
        )


class ArticuloAlmacenOut(BaseModel):
    """ArticuloAlmacenSerializer (esdartal)."""

    id: int
    aaalmacen: str
    aacostpro: str
    aaulticos: str
    aatriger: bool
    aaultidoc: str
    aainditie: str
    aainventa: str | None
    aaestock: str | None
    aasituaci: bool
    aacancomc: str | None
    aacancoms: str | None
    aacanvenc: str | None
    aacanvens: str | None
    aacostfle: str | None
    aaproceso: bool | None
    aautilida: str | None
    aaperdida: str | None
    aaactivo: bool | None
    aaubicaci: str | None
    aaprecio1: str | None
    aaprecio2: str | None
    aaprecio3: str | None
    aaprecio4: str | None
    aaprecio5: str | None
    aaprecio6: str | None
    aaprecio7: str | None
    aaprecio8: str | None
    aaprecio9: str | None
    aapreci10: str | None
    aagananc1: str
    aagananc2: str
    aagananc3: str
    aagananc4: str
    aagananc5: str
    aagananc6: str
    aagananc7: str
    aagananc8: str
    aagananc9: str
    aaganan10: str
    aaescala1: str | None
    aaescala2: str | None
    aaescala3: str | None
    aaescala4: str | None
    aaescala5: str | None
    aaescala6: str | None
    aaescala7: str | None
    aaescala8: str | None
    aaescala9: str | None
    aaescal10: str | None
    aamonpre1: str | None
    aamonpre2: str | None
    aamonpre3: str | None
    aamonpre4: str | None
    aamonpre5: str | None
    aamonpre6: str | None
    aamonpre7: str | None
    aamonpre8: str | None
    aamonpre9: str | None
    aamonpr10: str | None
    aaobserva: str | None
    aaindiexp: str
    aaarticul: str

    @classmethod
    def desde(cls, p: Any) -> "ArticuloAlmacenOut":
        return cls(
            id=p.id,
            aaalmacen=p.aaalmacen,
            aacostpro=decimal_drf(p.aacostpro) or "",
            aaulticos=decimal_drf(p.aaulticos) or "",
            aatriger=p.aatriger,
            aaultidoc=p.aaultidoc,
            aainditie=decimal_drf(p.aainditie) or "",
            aainventa=decimal_drf(p.aainventa),
            aaestock=decimal_drf(p.aaestock),
            aasituaci=p.aasituaci,
            aacancomc=decimal_drf(p.aacancomc),
            aacancoms=decimal_drf(p.aacancoms),
            aacanvenc=decimal_drf(p.aacanvenc),
            aacanvens=decimal_drf(p.aacanvens),
            aacostfle=decimal_drf(p.aacostfle),
            aaproceso=p.aaproceso,
            aautilida=decimal_drf(p.aautilida),
            aaperdida=decimal_drf(p.aaperdida),
            aaactivo=p.aaactivo,
            aaubicaci=p.aaubicaci,
            aaprecio1=decimal_drf(p.aaprecio1),
            aaprecio2=decimal_drf(p.aaprecio2),
            aaprecio3=decimal_drf(p.aaprecio3),
            aaprecio4=decimal_drf(p.aaprecio4),
            aaprecio5=decimal_drf(p.aaprecio5),
            aaprecio6=decimal_drf(p.aaprecio6),
            aaprecio7=decimal_drf(p.aaprecio7),
            aaprecio8=decimal_drf(p.aaprecio8),
            aaprecio9=decimal_drf(p.aaprecio9),
            aapreci10=decimal_drf(p.aapreci10),
            aagananc1=decimal_drf(p.aagananc1) or "",
            aagananc2=decimal_drf(p.aagananc2) or "",
            aagananc3=decimal_drf(p.aagananc3) or "",
            aagananc4=decimal_drf(p.aagananc4) or "",
            aagananc5=decimal_drf(p.aagananc5) or "",
            aagananc6=decimal_drf(p.aagananc6) or "",
            aagananc7=decimal_drf(p.aagananc7) or "",
            aagananc8=decimal_drf(p.aagananc8) or "",
            aagananc9=decimal_drf(p.aagananc9) or "",
            aaganan10=decimal_drf(p.aaganan10) or "",
            aaescala1=decimal_drf(p.aaescala1),
            aaescala2=decimal_drf(p.aaescala2),
            aaescala3=decimal_drf(p.aaescala3),
            aaescala4=decimal_drf(p.aaescala4),
            aaescala5=decimal_drf(p.aaescala5),
            aaescala6=decimal_drf(p.aaescala6),
            aaescala7=decimal_drf(p.aaescala7),
            aaescala8=decimal_drf(p.aaescala8),
            aaescala9=decimal_drf(p.aaescala9),
            aaescal10=decimal_drf(p.aaescal10),
            aamonpre1=decimal_drf(p.aamonpre1),
            aamonpre2=decimal_drf(p.aamonpre2),
            aamonpre3=decimal_drf(p.aamonpre3),
            aamonpre4=decimal_drf(p.aamonpre4),
            aamonpre5=decimal_drf(p.aamonpre5),
            aamonpre6=decimal_drf(p.aamonpre6),
            aamonpre7=decimal_drf(p.aamonpre7),
            aamonpre8=decimal_drf(p.aamonpre8),
            aamonpre9=decimal_drf(p.aamonpre9),
            aamonpr10=decimal_drf(p.aamonpr10),
            aaobserva=p.aaobserva,
            aaindiexp=decimal_drf(p.aaindiexp) or "",
            aaarticul=p.aaarticul,
        )


class ArticuloAlmacenDetailOut(BaseModel):
    """ArticuloAlmacenDetailSerializer (esdartal)."""

    id: int
    articulo_clave: str
    articulo_desc: str
    aaalmacen: str
    aacostpro: str
    aaulticos: str
    aatriger: bool
    aaultidoc: str
    aainditie: str
    aainventa: str | None
    aaestock: str | None
    aasituaci: bool
    aacancomc: str | None
    aacancoms: str | None
    aacanvenc: str | None
    aacanvens: str | None
    aacostfle: str | None
    aaproceso: bool | None
    aautilida: str | None
    aaperdida: str | None
    aaactivo: bool | None
    aaubicaci: str | None
    aaprecio1: str | None
    aaprecio2: str | None
    aaprecio3: str | None
    aaprecio4: str | None
    aaprecio5: str | None
    aaprecio6: str | None
    aaprecio7: str | None
    aaprecio8: str | None
    aaprecio9: str | None
    aapreci10: str | None
    aagananc1: str
    aagananc2: str
    aagananc3: str
    aagananc4: str
    aagananc5: str
    aagananc6: str
    aagananc7: str
    aagananc8: str
    aagananc9: str
    aaganan10: str
    aaescala1: str | None
    aaescala2: str | None
    aaescala3: str | None
    aaescala4: str | None
    aaescala5: str | None
    aaescala6: str | None
    aaescala7: str | None
    aaescala8: str | None
    aaescala9: str | None
    aaescal10: str | None
    aamonpre1: str | None
    aamonpre2: str | None
    aamonpre3: str | None
    aamonpre4: str | None
    aamonpre5: str | None
    aamonpre6: str | None
    aamonpre7: str | None
    aamonpre8: str | None
    aamonpre9: str | None
    aamonpr10: str | None
    aaobserva: str | None
    aaindiexp: str
    aaarticul: str

    @classmethod
    def desde(cls, p: Any, articulo_clave: str, articulo_desc: str) -> "ArticuloAlmacenDetailOut":
        base = ArticuloAlmacenOut.desde(p).model_dump()
        base.pop("id")
        return cls(
            id=p.id,
            articulo_clave=articulo_clave,
            articulo_desc=articulo_desc,
            **base,
        )


# ============================================================================
# Escalas de precios por almacén (esdplaes)
# ============================================================================


class EscalaPreciosOut(BaseModel):
    """PlazosEntregaSerializer (esdplaes)."""

    pealmacen: str
    peaplinub: str | None
    pemastnub: str | None
    pemastloc: str | None
    pealmaser: bool
    petriger: bool
    peestado: bool | None
    pefechmod: str | None
    pegananc1: str | None
    pegananc2: str | None
    pegananc3: str | None
    pegananc4: str | None
    pegananc5: str | None
    pegananc6: str | None
    pegananc7: str | None
    pegananc8: str | None
    pegananc9: str | None
    peganan10: str | None
    peescala1: str | None
    peescala2: str | None
    peescala3: str | None
    peescala4: str | None
    peescala5: str | None
    peescala6: str | None
    peescala7: str | None
    peescala8: str | None
    peescala9: str | None
    peescal10: str | None
    pemonpre1: str | None
    pemonpre2: str | None
    pemonpre3: str | None
    pemonpre4: str | None
    pemonpre5: str | None
    pemonpre6: str | None
    pemonpre7: str | None
    pemonpre8: str | None
    pemonpre9: str | None
    pemonpr10: str | None
    peindiexp: str

    @classmethod
    def desde(cls, p: Any) -> "EscalaPreciosOut":
        return cls(
            pealmacen=p.pealmacen,
            peaplinub=p.peaplinub,
            pemastnub=p.pemastnub,
            pemastloc=p.pemastloc,
            pealmaser=p.pealmaser,
            petriger=p.petriger,
            peestado=p.peestado,
            pefechmod=fecha_drf(p.pefechmod),
            pegananc1=decimal_drf(p.pegananc1),
            pegananc2=decimal_drf(p.pegananc2),
            pegananc3=decimal_drf(p.pegananc3),
            pegananc4=decimal_drf(p.pegananc4),
            pegananc5=decimal_drf(p.pegananc5),
            pegananc6=decimal_drf(p.pegananc6),
            pegananc7=decimal_drf(p.pegananc7),
            pegananc8=decimal_drf(p.pegananc8),
            pegananc9=decimal_drf(p.pegananc9),
            peganan10=decimal_drf(p.peganan10),
            peescala1=decimal_drf(p.peescala1),
            peescala2=decimal_drf(p.peescala2),
            peescala3=decimal_drf(p.peescala3),
            peescala4=decimal_drf(p.peescala4),
            peescala5=decimal_drf(p.peescala5),
            peescala6=decimal_drf(p.peescala6),
            peescala7=decimal_drf(p.peescala7),
            peescala8=decimal_drf(p.peescala8),
            peescala9=decimal_drf(p.peescala9),
            peescal10=decimal_drf(p.peescal10),
            pemonpre1=decimal_drf(p.pemonpre1),
            pemonpre2=decimal_drf(p.pemonpre2),
            pemonpre3=decimal_drf(p.pemonpre3),
            pemonpre4=decimal_drf(p.pemonpre4),
            pemonpre5=decimal_drf(p.pemonpre5),
            pemonpre6=decimal_drf(p.pemonpre6),
            pemonpre7=decimal_drf(p.pemonpre7),
            pemonpre8=decimal_drf(p.pemonpre8),
            pemonpre9=decimal_drf(p.pemonpre9),
            pemonpr10=decimal_drf(p.pemonpr10),
            peindiexp=decimal_drf(p.peindiexp) or "",
        )


# ============================================================================
# Inventario físico (estinven / esdinven)
# ============================================================================


class FisicoOut(BaseModel):
    """InventarioFisicoSerializer (estinven)."""

    inconsecu: str
    ina: bool
    inb: bool
    inc: bool
    ind: bool
    infechini: str | None
    infechter: str | None
    inestado: bool
    inperdida: str | None
    ingananci: str | None
    inrespons: str | None
    inconfigu: bool

    @classmethod
    def desde(cls, p: Any) -> "FisicoOut":
        return cls(
            inconsecu=p.inconsecu,
            ina=p.ina,
            inb=p.inb,
            inc=p.inc,
            ind=p.ind,
            infechini=fecha_hora_drf(p.infechini),
            infechter=fecha_hora_drf(p.infechter),
            inestado=p.inestado,
            inperdida=decimal_drf(p.inperdida),
            ingananci=decimal_drf(p.ingananci),
            inrespons=p.inrespons,
            inconfigu=p.inconfigu,
        )


class FisicoListOut(FisicoOut):
    """InventarioFisicoListSerializer (estinven + total_detalles)."""

    total_detalles: int

    @classmethod
    def desde(cls, p: Any, total_detalles: int = 0) -> "FisicoListOut":
        base = FisicoOut.desde(p).model_dump()
        return cls(**base, total_detalles=total_detalles)


class FisicoDetalleOut(BaseModel):
    """InventarioFisicoDetalleSerializer (esdinven)."""

    pk: str
    articulo_descripcion: str
    infechhor: str
    ininvea: str | None
    ininveb: str | None
    ininvec: str | None
    ininved: str | None
    inarticul: str
    incostina: str | None
    incostinb: str | None
    incostinc: str | None
    incostind: str | None
    inresulta: str | None
    inestado: bool
    inobserva: str | None
    incantida: str | None
    infechcom: str | None
    indescri: str | None
    inconsinv: str

    @classmethod
    def desde(cls, row: Any) -> "FisicoDetalleOut":
        p, cardescri_fallback = row
        descripcion = p.indescri if p.indescri else (cardescri_fallback or "")
        pk = json.dumps(
            [p.inconsinv, p.infechhor.isoformat(), p.inarticul],
            ensure_ascii=False,
        )
        return cls(
            pk=pk,
            articulo_descripcion=descripcion,
            infechhor=fecha_hora_drf(p.infechhor) or "",
            ininvea=decimal_drf(p.ininvea),
            ininveb=decimal_drf(p.ininveb),
            ininvec=decimal_drf(p.ininvec),
            ininved=decimal_drf(p.ininved),
            inarticul=p.inarticul,
            incostina=decimal_drf(p.incostina),
            incostinb=decimal_drf(p.incostinb),
            incostinc=decimal_drf(p.incostinc),
            incostind=decimal_drf(p.incostind),
            inresulta=p.inresulta,
            inestado=p.inestado,
            inobserva=p.inobserva,
            incantida=decimal_drf(p.incantida),
            infechcom=fecha_drf(p.infechcom),
            indescri=p.indescri,
            inconsinv=p.inconsinv,
        )
