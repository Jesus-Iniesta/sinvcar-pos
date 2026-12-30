"""Caché en Redis para catálogos que cambian poco."""

import json
from collections.abc import Awaitable, Callable
from typing import Annotated, Any, TypeVar, cast

from fastapi import Depends, Request
from redis.asyncio import Redis

from app.core.config import Settings
from app.core.redis import get_redis

PREFIJO = "sinvcar:catalogo"

T = TypeVar("T")


class CacheCatalogos:
    """Caché JSON con TTL corto; las respuestas ya vienen serializadas por Pydantic."""

    def __init__(self, redis: Redis, ttl_segundos: int) -> None:
        self._r = redis
        self._ttl = ttl_segundos

    @staticmethod
    def clave(recurso: str, request: Request) -> str:
        """Incluye el recurso, el host y todos los parámetros de consulta."""
        return f"{PREFIJO}:{recurso}:{request.url}"

    async def obtener(self, clave: str) -> Any:
        if self._ttl <= 0:
            return None
        valor = await self._r.get(clave)
        return None if valor is None else json.loads(valor)

    async def guardar(self, clave: str, valor: Any) -> None:
        if self._ttl > 0:
            await self._r.set(clave, json.dumps(valor, ensure_ascii=False), ex=self._ttl)

    async def obtener_o_calcular(
        self,
        clave: str,
        calcular: Callable[[], Awaitable[T]],
    ) -> T:
        cacheado = await self.obtener(clave)
        if cacheado is not None:
            return cast(T, cacheado)
        valor = await calcular()
        if valor is not None:
            await self.guardar(clave, valor)
        return valor


def get_cache_catalogos(
    request: Request,
    redis: Annotated[Redis, Depends(get_redis)],
) -> CacheCatalogos:
    settings: Settings = request.app.state.settings
    return CacheCatalogos(redis, settings.CATALOGOS_CACHE_SECONDS)


CacheCatalogosDep = Annotated[CacheCatalogos, Depends(get_cache_catalogos)]
