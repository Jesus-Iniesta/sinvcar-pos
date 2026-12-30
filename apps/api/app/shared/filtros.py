"""Búsqueda y ordenamiento compatibles con DRF.

Se aplican solo sobre los campos que declara cada ViewSet
(`search_fields`, `ordering_fields`). Devuelven la consulta SQLAlchemy
modificada, lista para ejecutarse.
"""

import re
from collections.abc import Mapping, Sequence
from typing import Any

from sqlalchemy import Select, asc, desc, or_

_SMART_SPLIT_RE = re.compile(
    r"""((?:
        [^\s'"]*
        (?:
            (?:"(?:[^"\\]|\\.)*" | '(?:[^'\\]|\\.)*')
            [^\s'"]*
        )+
    ) | \S+)""",
    re.VERBOSE,
)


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


def _unescape_string_literal(valor: str) -> str:
    if not valor or valor[0] not in "\"'" or valor[-1] != valor[0]:
        return valor
    comilla = valor[0]
    return valor[1:-1].replace(f"\\{comilla}", comilla).replace("\\\\", "\\")


def terminos_busqueda(search: str | None) -> list[str]:
    """Equivalente a `rest_framework.filters.search_smart_split`."""
    if not search:
        return []
    terminos: list[str] = []
    for fragmento in _SMART_SPLIT_RE.findall(search):
        fragmento = fragmento.strip(",")
        if fragmento.startswith(('"', "'")) and fragmento[0] == fragmento[-1]:
            terminos.append(_unescape_string_literal(fragmento))
        else:
            terminos.extend(parte.strip() for parte in fragmento.split(",") if parte)
    return terminos


def aplicar_busqueda_drf(
    query: Any,
    columnas: Sequence[Any],
    search: str | None,
) -> Any:
    """SearchFilter de DRF: cada término (AND) coincide en alguna columna (OR)."""
    for termino in terminos_busqueda(search):
        condiciones = [columna.ilike(f"%{termino}%") for columna in columnas]
        if condiciones:
            query = query.where(or_(*condiciones))
    return query


def aplicar_ordenamiento_drf(
    query: Any,
    columnas_por_campo: Mapping[str, Any],
    ordering: str | None,
    por_defecto: Sequence[str] = (),
) -> Any:
    """OrderingFilter de DRF: si no hay campos válidos cae al orden por defecto."""
    campos = list(por_defecto)
    if ordering:
        solicitados = [campo.strip() for campo in ordering.split(",") if campo.strip()]
        validos = [campo for campo in solicitados if campo.lstrip("-") in columnas_por_campo]
        if validos:
            campos = validos
    expresiones = []
    for campo in campos:
        descendente = campo.startswith("-")
        columna = columnas_por_campo[campo.lstrip("-")]
        expresiones.append(desc(columna) if descendente else asc(columna))
    if expresiones:
        query = query.order_by(*expresiones)
    return query
