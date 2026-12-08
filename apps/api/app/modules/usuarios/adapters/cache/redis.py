"""Adaptadores Redis: refresh tokens revocados y caché de tareas por usuario."""

import json
import math
from datetime import UTC, datetime

from redis.asyncio import Redis

PREFIJO = "sinvcar"


class RedisRevocacionTokens:
    """Clave por jti con TTL hasta la expiración del token."""

    def __init__(self, redis: Redis) -> None:
        self._r = redis

    @staticmethod
    def _clave(jti: str) -> str:
        return f"{PREFIJO}:jwt:revocado:{jti}"

    async def revocar(self, jti: str, expira: datetime) -> None:
        ttl = math.ceil((expira - datetime.now(UTC)).total_seconds())
        if ttl > 0:
            await self._r.set(self._clave(jti), "1", ex=ttl)

    async def esta_revocado(self, jti: str) -> bool:
        return bool(await self._r.exists(self._clave(jti)))


class RedisTareasCache:
    def __init__(self, redis: Redis, ttl_segundos: int) -> None:
        self._r = redis
        self._ttl = ttl_segundos

    @staticmethod
    def _clave(cusclave: str) -> str:
        return f"{PREFIJO}:tareas:{cusclave}"

    async def obtener(self, cusclave: str) -> frozenset[str] | None:
        if self._ttl <= 0:
            return None
        valor = await self._r.get(self._clave(cusclave))
        return None if valor is None else frozenset(json.loads(valor))

    async def guardar(self, cusclave: str, tareas: frozenset[str]) -> None:
        if self._ttl > 0:
            await self._r.set(self._clave(cusclave), json.dumps(sorted(tareas)), ex=self._ttl)
