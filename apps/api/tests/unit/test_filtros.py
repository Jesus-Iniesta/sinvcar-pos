"""Pruebas de búsqueda y ordenamiento compatibles con DRF (paso 1.1)."""

from typing import Any

from sqlalchemy import Column, Integer, Select, String
from sqlalchemy import select as sa_select
from sqlalchemy.orm import DeclarativeBase

from app.shared.filtros import aplicar_busqueda, aplicar_ordenamiento


class Base(DeclarativeBase):
    pass


class ModeloPrueba(Base):
    __tablename__ = "modelo_prueba"

    id = Column(Integer, primary_key=True)
    nombre = Column(String)
    codigo = Column(String)
    descripcion = Column(String)


def _consulta() -> Select[Any]:
    return sa_select(ModeloPrueba)


def test_aplicar_busqueda_sin_texto_devuelve_consulta_sin_cambios() -> None:
    query = _consulta()
    resultado = aplicar_busqueda(query, ModeloPrueba, "", ["nombre", "codigo"])
    assert resultado is query


def test_aplicar_busqueda_sin_campos_devuelve_consulta_sin_cambios() -> None:
    query = _consulta()
    resultado = aplicar_busqueda(query, ModeloPrueba, "foo", [])
    assert resultado is query


def test_aplicar_busqueda_agrega_where_ilike() -> None:
    query = _consulta()
    resultado = aplicar_busqueda(query, ModeloPrueba, "foo", ["nombre", "codigo"])
    assert resultado is not query
    sql = str(resultado).upper()
    assert "NOMBRE" in sql
    assert "CODIGO" in sql
    assert "LIKE" in sql
    assert "LOWER" in sql


def test_aplicar_busqueda_ignora_campo_inexistente() -> None:
    query = _consulta()
    resultado = aplicar_busqueda(query, ModeloPrueba, "foo", ["nombre", "inexistente"])
    assert resultado is not query
    sql = str(resultado).upper()
    assert "NOMBRE" in sql
    assert "INEXISTENTE" not in sql


def test_aplicar_ordenamiento_sin_parametro_devuelve_consulta_sin_cambios() -> None:
    query = _consulta()
    resultado = aplicar_ordenamiento(query, ModeloPrueba, None, ["nombre"])
    assert resultado is query


def test_aplicar_ordenamiento_ascendente() -> None:
    query = _consulta()
    resultado = aplicar_ordenamiento(query, ModeloPrueba, "nombre", ["nombre"])
    sql = str(resultado).upper()
    assert "ORDER BY" in sql
    assert "NOMBRE" in sql


def test_aplicar_ordenamiento_descendente() -> None:
    query = _consulta()
    resultado = aplicar_ordenamiento(query, ModeloPrueba, "-nombre", ["nombre"])
    sql = str(resultado).upper()
    assert "ORDER BY" in sql
    assert "NOMBRE" in sql
    assert "DESC" in sql


def test_aplicar_ordenamiento_ignora_campo_no_declarado() -> None:
    query = _consulta()
    resultado = aplicar_ordenamiento(query, ModeloPrueba, "inexistente", ["nombre"])
    assert resultado is query


def test_aplicar_ordenamiento_varios_campos() -> None:
    query = _consulta()
    resultado = aplicar_ordenamiento(query, ModeloPrueba, "-nombre,codigo", ["nombre", "codigo"])
    sql = str(resultado).upper()
    assert "ORDER BY" in sql
    assert "NOMBRE" in sql
    assert "CODIGO" in sql
