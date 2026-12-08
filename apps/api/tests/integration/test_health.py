import pytest
from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import Settings

pytestmark = pytest.mark.integration


async def _set_almacenes(settings: Settings, *rows: tuple[str, str, bool]) -> None:
    engine = create_async_engine(str(settings.DATABASE_URL))
    async with engine.begin() as conn:
        await conn.execute(text("DELETE FROM esdplaes"))
        for pealmacen, pemastnub, pealmaser in rows:
            await conn.execute(
                text("INSERT INTO esdplaes (pealmacen, pemastnub, pealmaser) VALUES (:a, :m, :s)"),
                {"a": pealmacen, "m": pemastnub, "s": pealmaser},
            )
    await engine.dispose()


async def test_health_ok_nodo_central(client: AsyncClient, settings: Settings) -> None:
    await _set_almacenes(settings, ("A", "A", True), ("B", "A", False))
    resp = await client.get("/api/v2/health")
    assert resp.status_code == 200
    assert resp.json() == {
        "status": "ok",
        "database": "ok",
        "redis": "ok",
        "node_role": "CENTRAL",
    }


async def test_health_nodo_tienda(client: AsyncClient, settings: Settings) -> None:
    await _set_almacenes(settings, ("B", "A", True))
    resp = await client.get("/api/v2/health")
    assert resp.json()["node_role"] == "TIENDA"


async def test_rol_por_defecto_central_si_falta_maestro(
    client: AsyncClient, settings: Settings
) -> None:
    await _set_almacenes(settings, ("A", "A", False))
    resp = await client.get("/api/v2/health")
    assert resp.status_code == 200
    assert resp.json()["node_role"] == "CENTRAL"
    assert client.app.state.node_role is None  # type: ignore[attr-defined]  # no se cachea


async def test_health_503_si_redis_cae(client: AsyncClient) -> None:
    await client.app.state.redis.aclose()  # type: ignore[attr-defined]
    client.app.state.redis = type(client.app.state.redis).from_url(  # type: ignore[attr-defined]
        "redis://127.0.0.1:1/0", socket_connect_timeout=0.2
    )
    resp = await client.get("/api/v2/health")
    assert resp.status_code == 503
    assert resp.json()["redis"] == "error"
    assert resp.json()["database"] == "ok"


async def test_mapeos_coinciden_con_esquema_creado(settings: Settings) -> None:
    from scripts.verificar_esquema import main

    assert await main(str(settings.DATABASE_URL)) == 0
