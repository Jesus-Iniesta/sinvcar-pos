"""Esquemas de entrada/salida con los mismos nombres y orden de campos que Django."""

from typing import Any

from pydantic import BaseModel


class ProveedorListOut(BaseModel):
    """ProveedorListSerializer (escprove)."""

    cprclave: str
    cprnombre: str
    cprrfc: str | None
    cprtelefo: str | None
    cpremail: str | None

    @classmethod
    def desde(cls, p: Any) -> "ProveedorListOut":
        return cls(
            cprclave=p.cprclave,
            cprnombre=p.cprnombre,
            cprrfc=p.cprrfc,
            cprtelefo=p.cprtelefo,
            cpremail=p.cpremail,
        )


class ProveedorOut(BaseModel):
    """ProveedorSerializer (escprove)."""

    cprclave: str
    cprnombre: str
    cprrfc: str | None
    cprdirecc: str | None
    cprtelefo: str | None
    cpremail: str | None
    cprbanco: str | None
    cprclabe: str | None
    cprcuenta: str | None
    cprobserv: str | None
    cprclave1: str | None

    @classmethod
    def desde(cls, p: Any) -> "ProveedorOut":
        return cls(
            cprclave=p.cprclave,
            cprnombre=p.cprnombre,
            cprrfc=p.cprrfc,
            cprdirecc=p.cprdirecc,
            cprtelefo=p.cprtelefo,
            cpremail=p.cpremail,
            cprbanco=p.cprbanco,
            cprclabe=p.cprclabe,
            cprcuenta=p.cprcuenta,
            cprobserv=p.cprobserv,
            cprclave1=p.cprclave1,
        )
