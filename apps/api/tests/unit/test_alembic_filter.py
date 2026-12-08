from sqlalchemy import Column, Integer, MetaData, String, Table

from app.core.db import Base, LegacyBase, include_object_for_alembic

MANAGED = frozenset({"tabla_nueva"})


def _incluye(obj: object, name: str | None, type_: str, reflected: bool = True) -> bool:
    return include_object_for_alembic(obj, name, type_, reflected, None, managed_tables=MANAGED)


def test_ignora_tablas_legadas_y_de_django() -> None:
    meta = MetaData()
    for nombre in ("escartic", "auth_user", "token_blacklist_outstandingtoken"):
        tabla = Table(nombre, meta, Column("id", Integer, primary_key=True))
        assert not _incluye(tabla, nombre, "table")
        assert not _incluye(tabla.c.id, "id", "column")


def test_incluye_tablas_nuevas_y_sus_objetos() -> None:
    tabla = Table("tabla_nueva", MetaData(), Column("id", Integer, primary_key=True))
    assert _incluye(tabla, "tabla_nueva", "table", reflected=False)
    assert _incluye(tabla.c.id, "id", "column")


def test_metadatos_legado_y_nuevo_no_se_mezclan() -> None:
    import app.modules.inventario.adapters.db.models  # noqa: F401  registra tablas

    assert "escartic" in LegacyBase.metadata.tables
    assert not set(LegacyBase.metadata.tables) & set(Base.metadata.tables)


def test_columnas_en_mayusculas_se_citan() -> None:
    from app.modules.inventario.adapters.db.models import Estinven

    columna = Estinven.__table__.c.INCONSECU
    assert isinstance(columna.type, String)
    assert columna.name == "INCONSECU"
