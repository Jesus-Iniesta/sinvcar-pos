"""Paginación compatible con DRF (PageNumberPagination).

Devuelve respuestas con la forma `{"count", "next", "previous", "results"}`,
donde `next` y `previous` son URLs absolutas (o `None`).
"""

from collections.abc import Mapping, Sequence
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

from fastapi import status

from app.core.errors import ApiError, detail
from app.core.i18n import Msg


def pagina_invalida() -> ApiError:
    return ApiError(status.HTTP_404_NOT_FOUND, detail(Msg("Invalid page.")))


def normalizar_paginacion(page: int, page_size: int) -> tuple[int, int]:
    """Valida `page` como DRF y normaliza `page_size` (0 o negativo usa el default)."""
    if page < 1:
        raise pagina_invalida()
    if page_size <= 0:
        page_size = PageNumberPagination.default_page_size
    return page, page_size


def _construir_url_absoluta(base_url: str, params: Mapping[str, object]) -> str:
    """Construye una URL absoluta añadiendo o reemplazando parámetros de consulta."""
    partes = urlparse(base_url)
    query = dict(parse_qsl(partes.query, keep_blank_values=True))
    for clave, valor in params.items():
        if valor is None or valor == "":
            query.pop(clave, None)
        else:
            query[clave] = str(valor)
    nuevas_query = urlencode(query)
    return urlunparse(
        (partes.scheme, partes.netloc, partes.path, partes.params, nuevas_query, partes.fragment)
    )


class PageNumberPagination:
    """Paginación estilo DRF `PageNumberPagination`.

    Parámetros: `page` (default 1) y `page_size` (default 20).
    """

    default_page_size = 20

    def __init__(
        self,
        page: int = 1,
        page_size: int | None = None,
        max_page_size: int | None = None,
    ) -> None:
        self.page = max(1, page)
        if page_size is not None and page_size > 0:
            self.page_size = page_size
        else:
            self.page_size = self.default_page_size
        self.max_page_size = max_page_size
        if self.max_page_size is not None and self.page_size > self.max_page_size:
            self.page_size = self.max_page_size

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        return self.page_size

    def get_paginated_response(
        self,
        total: int,
        results: Sequence[object],
        base_url: str,
        extra_params: Mapping[str, object] | None = None,
    ) -> dict[str, object | None]:
        """Devuelve el diccionario de respuesta paginada."""
        extra_params = dict(extra_params or {})
        page_size = self.page_size
        total_pages = (total + page_size - 1) // page_size if total > 0 else 0
        if self.page > 1 and self.page > max(total_pages, 1):
            raise pagina_invalida()

        siguiente_url: str | None = None
        if self.page < total_pages:
            siguiente_url = _construir_url_absoluta(
                base_url, {**extra_params, "page": self.page + 1, "page_size": page_size}
            )

        anterior_url: str | None = None
        if self.page > 1:
            anterior_url = _construir_url_absoluta(
                base_url, {**extra_params, "page": self.page - 1, "page_size": page_size}
            )

        return {
            "count": total,
            "next": siguiente_url,
            "previous": anterior_url,
            "results": results,
        }
