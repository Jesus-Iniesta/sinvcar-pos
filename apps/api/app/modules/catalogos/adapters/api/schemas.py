"""Esquemas de entrada/salida con los mismos nombres y orden de campos que Django."""

from typing import Any

from pydantic import BaseModel

# ============================================================================
# Clientes (escclien)
# ============================================================================


class ClienteListOut(BaseModel):
    """ClienteListSerializer (escclien)."""

    cclrfc: str
    cclnombre: str
    ccltelefo: str | None
    cclemail: str | None
    cclestado: str | None

    @classmethod
    def desde(cls, p: Any) -> "ClienteListOut":
        return cls(
            cclrfc=p.cclrfc,
            cclnombre=p.cclnombre,
            ccltelefo=p.ccltelefo,
            cclemail=p.cclemail,
            cclestado=p.cclestado,
        )


class ClienteOut(BaseModel):
    """ClienteSerializer (escclien)."""

    cclrfc: str
    cclnombre: str
    ccldirecc: str | None
    ccltelefo: str | None
    cclobserv: str | None
    cclcalle: str | None
    cclcoloni: str | None
    cclcp: str | None
    cclestado: str | None
    ccllocali: str | None
    cclmunici: str | None
    cclnumeex: str | None
    cclnumein: str | None
    cclpais: str | None
    cclrefere: str | None
    cclemail: str | None
    ccluso: str | None
    cclregfis: str | None
    cclregtri: str | None

    @classmethod
    def desde(cls, p: Any) -> "ClienteOut":
        return cls(
            cclrfc=p.cclrfc,
            cclnombre=p.cclnombre,
            ccldirecc=p.ccldirecc,
            ccltelefo=p.ccltelefo,
            cclobserv=p.cclobserv,
            cclcalle=p.cclcalle,
            cclcoloni=p.cclcoloni,
            cclcp=p.cclcp,
            cclestado=p.cclestado,
            ccllocali=p.ccllocali,
            cclmunici=p.cclmunici,
            cclnumeex=p.cclnumeex,
            cclnumein=p.cclnumein,
            cclpais=p.cclpais,
            cclrefere=p.cclrefere,
            cclemail=p.cclemail,
            ccluso=p.ccluso,
            cclregfis=p.cclregfis,
            cclregtri=p.cclregtri,
        )


# ============================================================================
# Conceptos de Gastos (escconce)
# ============================================================================


class ConceptoGastoOut(BaseModel):
    """ConceptoGastoSerializer (escconce)."""

    ccoclave: str
    ccodescri: str
    ccotipcon: bool
    ccotriger: bool

    @classmethod
    def desde(cls, p: Any) -> "ConceptoGastoOut":
        return cls(
            ccoclave=p.ccoclave,
            ccodescri=p.ccodescri,
            ccotipcon=p.ccotipcon,
            ccotriger=p.ccotriger,
        )


# ============================================================================
# Empleados (escemple)
# ============================================================================


class EmpleadoOut(BaseModel):
    """EmpleadoSerializer (escemple)."""

    emconsecu: str
    emalmacen: str | None
    emnombre: str
    emfeching: str | None
    emfechter: str | None
    emfechnac: str | None
    emdirecci: str | None
    emtelefon: str | None
    ememail: str | None
    empuesto: str | None
    emrespons: str | None
    emnomina: bool
    emformpag: str | None
    emsueldo: str | None
    empseudon: str | None

    @classmethod
    def desde(cls, p: Any) -> "EmpleadoOut":
        return cls(
            emconsecu=p.emconsecu,
            emalmacen=p.emalmacen,
            emnombre=p.emnombre,
            emfeching=p.emfeching,
            emfechter=p.emfechter,
            emfechnac=p.emfechnac,
            emdirecci=p.emdirecci,
            emtelefon=p.emtelefon,
            ememail=p.ememail,
            empuesto=p.empuesto,
            emrespons=p.emrespons,
            emnomina=p.emnomina,
            emformpag=p.emformpag,
            emsueldo=str(p.emsueldo) if p.emsueldo is not None else None,
            empseudon=p.empseudon,
        )


# ============================================================================
# Claves de Hacienda (eschacie)
# ============================================================================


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
            chainivig=p.chainivig,
            chafinvig=p.chafinvig,
            chaivatra=p.chaivatra,
            chaieps=p.chaieps,
            chacomple=p.chacomple,
        )


# ============================================================================
# Procesos (escproce)
# ============================================================================


class ProcesoOut(BaseModel):
    """ProcesoSerializer (escproce)."""

    cprclave: str
    cprdescri: str
    cprobserv: str | None
    cpractivo: bool

    @classmethod
    def desde(cls, p: Any) -> "ProcesoOut":
        return cls(
            cprclave=p.cprclave,
            cprdescri=p.cprdescri,
            cprobserv=p.cprobserv,
            cpractivo=p.cpractivo,
        )


# ============================================================================
# Gastos Catálogo (esdgasto)
# ============================================================================


class GastoListOut(BaseModel):
    """GastoListSerializer (esdgasto)."""

    gaconsecu: str
    gafecha: str | None
    gaconcept: str | None
    gadescrip: str | None
    gamontefe: str | None
    gaestado: bool
    gaalmacen: str | None

    @classmethod
    def desde(cls, p: Any) -> "GastoListOut":
        return cls(
            gaconsecu=p.gaconsecu,
            gafecha=p.gafecha,
            gaconcept=p.gaconcept,
            gadescrip=p.gadescrip,
            gamontefe=str(p.gamontefe) if p.gamontefe is not None else None,
            gaestado=p.gaestado,
            gaalmacen=p.gaalmacen,
        )


class GastoOut(BaseModel):
    """GastoSerializer (esdgasto)."""

    gaconsecu: str
    gafecha: str | None
    gaconcept: str | None
    gamontefe: str | None
    gacantida: str | None
    gamontche: str | None
    ganumeche: str | None
    gafolio: str | None
    gadescrip: str | None
    gaaplicac: str | None
    gaestado: bool
    gaalmacen: str | None

    @classmethod
    def desde(cls, p: Any) -> "GastoOut":
        return cls(
            gaconsecu=p.gaconsecu,
            gafecha=p.gafecha,
            gaconcept=p.gaconcept,
            gamontefe=str(p.gamontefe) if p.gamontefe is not None else None,
            gacantida=str(p.gacantida) if p.gacantida is not None else None,
            gamontche=str(p.gamontche) if p.gamontche is not None else None,
            ganumeche=p.ganumeche,
            gafolio=p.gafolio,
            gadescrip=p.gadescrip,
            gaaplicac=p.gaaplicac,
            gaestado=p.gaestado,
            gaalmacen=p.gaalmacen,
        )


# ============================================================================
# Almacenes Traspaso (escalmtr)
# ============================================================================


class AlmacenTraspasoOut(BaseModel):
    """AlmacenTraspasoSerializer (escalmtr)."""

    catclave: str
    catdescri: str
    catclipro: str | None

    @classmethod
    def desde(cls, p: Any) -> "AlmacenTraspasoOut":
        return cls(
            catclave=p.catclave,
            catdescri=p.catdescri,
            catclipro=p.catclipro,
        )


# ============================================================================
# Usos Factura (escuso)
# ============================================================================


class UsoFacturaOut(BaseModel):
    """UsoFacturaSerializer (escuso)."""

    cusclave: str
    cusdescri: str

    @classmethod
    def desde(cls, p: Any) -> "UsoFacturaOut":
        return cls(
            cusclave=p.cusclave,
            cusdescri=p.cusdescri,
        )


# ============================================================================
# Formas Pago Factura (escforpa)
# ============================================================================


class FormaPagoFacturaOut(BaseModel):
    """FormaPagoFacturaSerializer (escforpa)."""

    cfpclave: str
    cfpdescri: str

    @classmethod
    def desde(cls, p: Any) -> "FormaPagoFacturaOut":
        return cls(
            cfpclave=p.cfpclave,
            cfpdescri=p.cfpdescri,
        )
