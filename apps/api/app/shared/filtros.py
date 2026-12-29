"""Búsqueda y ordenamiento compatibles con DRF.

Se aplican solo sobre los campos que declara cada ViewSet
(`search_fields`, `ordering_fields`). Devuelven la consulta SQLAlchemy
modificada, lista para ejecutarse.
"""

from typing import Any

from sqlalchemy import Select, asc, desc, or_


def aplicar_busqueda(
    query: Select[Any],
    modelo: object,
    search: str | None,
    search_fields: list[str],
) -> Select[Any]:
    """Aplica filtro `search` (búsqueda insensible a mayúsculas, operador OR)."""
    if not search or not search_fields:
        return query
    condiciones = []
    for nombre_campo in search_fields:
        columna = getattr(modelo, nombre_campo, None)
        if columna is None:
            continue
        condiciones.append(columna.ilike(f"%{search}%"))
    if condiciones:
        query = query.where(or_(*condiciones))
    return query


def aplicar_ordenamiento(
    query: Select[Any],
    modelo: object,
    ordering: str | None,
    ordering_fields: list[str],
) -> Select[Any]:
    """Aplica `ordering` (campos separados por comas, `-` para descendente)."""
    if not ordering:
        return query
    campos = [campo.strip() for campo in ordering.split(",") if campo.strip()]
    for campo in campos:
        descendente = campo.startswith("-")
        nombre = campo[1:] if descendente else campo
        if nombre not in ordering_fields:
            continue
        columna = getattr(modelo, nombre, None)
        if columna is None:
            continue
        query = query.order_by(desc(columna) if descendente else asc(columna))
    return query
