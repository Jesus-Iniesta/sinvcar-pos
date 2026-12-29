"""Pruebas de paginación compatible con DRF (paso 1.1)."""

import pytest

from app.shared.pagination import PageNumberPagination


@pytest.fixture
def paginacion() -> PageNumberPagination:
    return PageNumberPagination(page=1, page_size=5)


@pytest.mark.parametrize(
    ("page", "page_size", "esperado_pagina", "esperado_tamano"),
    [
        (1, 20, 1, 20),
        (3, 10, 3, 10),
        (1, None, 1, 20),
        (0, 10, 1, 10),
        (-5, 10, 1, 10),
        (2, 0, 2, 20),
    ],
)
def test_parametros_paginacion(
    page: int, page_size: int | None, esperado_pagina: int, esperado_tamano: int
) -> None:
    p = PageNumberPagination(page=page, page_size=page_size)
    assert p.page == esperado_pagina
    assert p.page_size == esperado_tamano


def test_offset_y_limite(paginacion: PageNumberPagination) -> None:
    assert paginacion.offset == 0
    assert paginacion.limit == 5


def test_respuesta_sin_resultados(paginacion: PageNumberPagination) -> None:
    respuesta = paginacion.get_paginated_response(
        total=0, results=[], base_url="http://localhost/api/v2/articulos/"
    )
    assert respuesta == {
        "count": 0,
        "next": None,
        "previous": None,
        "results": [],
    }


def test_primera_pagina_sin_anterior(paginacion: PageNumberPagination) -> None:
    respuesta = paginacion.get_paginated_response(
        total=25,
        results=["a", "b", "c", "d", "e"],
        base_url="http://localhost/api/v2/articulos/",
    )
    assert respuesta["count"] == 25
    assert respuesta["previous"] is None
    assert respuesta["next"] == "http://localhost/api/v2/articulos/?page=2&page_size=5"
    assert respuesta["results"] == ["a", "b", "c", "d", "e"]


def test_pagina_intermedia_tiene_siguiente_y_anterior() -> None:
    p = PageNumberPagination(page=2, page_size=5)
    respuesta = p.get_paginated_response(
        total=25,
        results=["f", "g", "h", "i", "j"],
        base_url="http://localhost/api/v2/articulos/?search=foo",
    )
    assert respuesta["count"] == 25
    assert (
        respuesta["previous"] == "http://localhost/api/v2/articulos/?search=foo&page=1&page_size=5"
    )
    assert respuesta["next"] == "http://localhost/api/v2/articulos/?search=foo&page=3&page_size=5"


def test_ultima_pagina_sin_siguiente() -> None:
    p = PageNumberPagination(page=5, page_size=5)
    respuesta = p.get_paginated_response(
        total=25,
        results=["y", "z"],
        base_url="http://localhost/api/v2/articulos/",
    )
    assert respuesta["count"] == 25
    assert respuesta["next"] is None
    assert respuesta["previous"] == "http://localhost/api/v2/articulos/?page=4&page_size=5"


def test_page_size_personalizado() -> None:
    p = PageNumberPagination(page=1, page_size=10)
    respuesta = p.get_paginated_response(
        total=100,
        results=list(range(10)),
        base_url="http://localhost/api/v2/articulos/",
    )
    assert respuesta["count"] == 100
    assert respuesta["next"] == "http://localhost/api/v2/articulos/?page=2&page_size=10"
    assert respuesta["previous"] is None


def test_max_page_size_limita_tamano() -> None:
    p = PageNumberPagination(page=1, page_size=100, max_page_size=50)
    assert p.page_size == 50
    respuesta = p.get_paginated_response(
        total=100,
        results=[],
        base_url="http://localhost/api/v2/articulos/",
    )
    assert respuesta["next"] == "http://localhost/api/v2/articulos/?page=2&page_size=50"
