"""Esquemas de entrada/salida con los mismos nombres y orden de campos que Django."""

from typing import Any

from pydantic import BaseModel, model_serializer

from app.modules.usuarios.application.dto import PerfilUsuarioSistema, PermisoTarea
from app.shared.formatos import fecha_hora_drf


class TokenObtainIn(BaseModel):
    username: str
    password: str


class TokenRefreshIn(BaseModel):
    refresh: str


class TokenVerifyIn(BaseModel):
    token: str


class TokenPairOut(BaseModel):
    """TokenObtainPairSerializer: `refresh` y después `access`."""

    refresh: str
    access: str


class TokenRefreshOut(BaseModel):
    """TokenRefreshSerializer con rotación: `access` y después `refresh`."""

    access: str
    refresh: str


class UsuarioOut(BaseModel):
    """UsuarioSerializer (escusuar). `nivel_nombre` se omite si no hay nivel."""

    usuclave: str
    usuusuar: str
    codnive: str | None
    usunombr: str
    usuapell: str
    usuemail: str
    usualmac: str
    usutelef: str | None
    usuactiv: bool
    usuultac: str | None
    nivel_nombre: str | None = None

    @model_serializer(mode="wrap")
    def _omitir_nivel_vacio(self, handler: Any) -> dict[str, Any]:
        datos: dict[str, Any] = handler(self)
        if datos.get("nivel_nombre") is None:
            datos.pop("nivel_nombre", None)
        return datos

    @classmethod
    def desde(cls, p: PerfilUsuarioSistema) -> "UsuarioOut":
        return cls(
            usuclave=p.cusclave,
            usuusuar=p.cususuario,
            codnive=p.cunivusu,
            usunombr=p.cusnombre,
            usuapell=p.cusapelli,
            usuemail=p.cusemail,
            usualmac=p.cusalmace,
            usutelef=p.custelef,
            usuactiv=p.cusactivo,
            usuultac=fecha_hora_drf(p.cusfecult),
            nivel_nombre=p.nivel_descripcion,
        )


class PermisoTareaOut(BaseModel):
    """TareaPermisoSerializer (esdtarpe)."""

    tpconsec: int
    codtare: str
    codusu: str
    codnive: str
    tppermis: bool
    tarea_nombre: str
    usuario_nombre: str
    tarinter: str | None
    ctacomando: str | None
    ctamodal: bool
    ctaedicio: bool
    ctaconsul: bool

    @classmethod
    def desde(cls, p: PermisoTarea) -> "PermisoTareaOut":
        return cls(
            tpconsec=p.id,
            codtare=p.ctaclave,
            codusu=p.cusclave,
            codnive=p.cnuclave,
            tppermis=p.tppermiso,
            tarea_nombre=p.ctadescri,
            usuario_nombre=p.cusnombre,
            tarinter=p.ctainterf,
            ctacomando=p.ctacomando,
            ctamodal=p.ctamodal,
            ctaedicio=p.ctaedicio,
            ctaconsul=p.ctaconsul,
        )


class NivelOut(BaseModel):
    """NivelUsuarioSerializer (escnivus)."""

    nvlclave: str
    nvldescri: str

    @classmethod
    def desde(cls, n: Any) -> "NivelOut":
        return cls(nvlclave=n.cnuclave, nvldescri=n.cnudescri)


class TareaOut(BaseModel):
    """TareaSerializer (esctarea)."""

    tarclave: str
    tardescr: str | None
    tarinter: str | None
    ctacomando: str | None
    ctamodal: bool
    ctaedicio: bool
    ctaconsul: bool

    @classmethod
    def desde(cls, t: Any) -> "TareaOut":
        return cls(
            tarclave=t.ctaclave,
            tardescr=t.ctadescri,
            tarinter=t.ctainterf,
            ctacomando=t.ctacomando,
            ctamodal=t.ctamodal,
            ctaedicio=t.ctaedicio,
            ctaconsul=t.ctaconsul,
        )


class UsuarioPerfilData(BaseModel):
    """Datos anidados del usuario de Django en PerfilUsuarioSerializer."""

    username: str | None
    email: str | None
    first_name: str | None
    last_name: str | None
    is_active: bool


class PerfilOut(BaseModel):
    """PerfilUsuarioSerializer (usuarios_perfilusuario)."""

    id: int
    user: int
    cusclave: str
    cunivusu: str | None
    custelef: str | None
    cusactivo: bool
    cusfecult: str | None
    usuario_username: str | None
    usuario_email: str | None
    usuario_data: UsuarioPerfilData | None = None

    @classmethod
    def desde(cls, p: Any, username: str | None, email: str | None) -> "PerfilOut":
        return cls(
            id=p.id,
            user=p.user,
            cusclave=p.cusclave,
            cunivusu=p.cunivusu,
            custelef=p.custelef,
            cusactivo=p.cusactivo,
            cusfecult=fecha_hora_drf(p.cusfecult),
            usuario_username=username,
            usuario_email=email,
            usuario_data=(
                UsuarioPerfilData(
                    username=username,
                    email=email,
                    first_name=None,
                    last_name=None,
                    is_active=False,
                )
                if username is not None
                else None
            ),
        )
