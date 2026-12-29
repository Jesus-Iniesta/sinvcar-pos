"""Comprobaciones sobre el script SQL que usan los tests de integración."""

from pathlib import Path

ESQUEMA_SQL = Path(__file__).resolve().parent.parent / "fixtures" / "esquema_test.sql"

TABLAS_MINIMAS = {
    "auth_user",
    "escnivus",
    "escusuar",
    "esctarea",
    "esdtarpe",
    "usuarios_perfilusuario",
    "esdplaes",
}


def test_esquema_fixture_tiene_tablas_minimas_y_ningun_dato_real() -> None:
    sql = ESQUEMA_SQL.read_text(encoding="utf-8")
    minusculas = sql.lower()
    assert "insert into" not in minusculas
    assert "copy " not in minusculas
    for tabla in TABLAS_MINIMAS:
        assert f"create table {tabla} (" in minusculas
