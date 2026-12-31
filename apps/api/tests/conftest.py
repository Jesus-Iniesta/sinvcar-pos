import os

# app.main crea la aplicación al importarse y exige configuración. Valores
# ficticios para tests; las pruebas de integración pasan su propia Settings.
os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://test:test@localhost:55432/test")
os.environ.setdefault("REDIS_URL", "redis://localhost:56379/15")
os.environ.setdefault("JWT_SIGNING_KEY", "clave-ficticia-de-pruebas")

"""Fixtures con PostgreSQL 18 y Redis 7 reales (Testcontainers).

Si Docker no está disponible, las pruebas de integración se saltan.
"""

import os
import shutil
import subprocess
from collections.abc import AsyncIterator, Iterator
from pathlib import Path
from typing import Any

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import Settings
from app.main import create_app
from tests.fixtures.django_ref import CLAVE_FICTICIA

POSTGRES_IMAGE = "postgres:18-alpine"
REDIS_IMAGE = "redis:7-alpine"
ESQUEMA_SQL = Path(__file__).resolve().parent / "fixtures" / "esquema_test.sql"


def _configurar_docker_host() -> None:
    """Usa el socket del contexto de Docker activo (p. ej. Docker Desktop en Linux).

    El SDK de Docker y Testcontainers solo miran DOCKER_HOST o /var/run/docker.sock.
    """
    if os.environ.get("DOCKER_HOST") or shutil.which("docker") is None:
        return
    try:
        host = subprocess.run(
            ["docker", "context", "inspect", "--format", "{{.Endpoints.docker.Host}}"],  # noqa: S607
            capture_output=True,
            text=True,
            timeout=5,
            check=True,
        ).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return
    if host:
        os.environ["DOCKER_HOST"] = host
        if "/.docker/desktop/" in host:
            # Docker Desktop corre en una VM: Ryuk debe montar el socket interno.
            os.environ.setdefault("TESTCONTAINERS_DOCKER_SOCKET_OVERRIDE", "/var/run/docker.sock")


def _docker_disponible() -> bool:
    _configurar_docker_host()
    try:
        import docker

        docker.from_env().ping()
    except Exception:
        return False
    return True


def pytest_collection_modifyitems(items: list[pytest.Item]) -> None:
    if _docker_disponible():
        return
    skip = pytest.mark.skip(reason="Docker no disponible")
    for item in items:
        if "integration" in item.keywords:
            item.add_marker(skip)


@pytest.fixture(scope="session")
def postgres_url() -> Iterator[str]:
    from testcontainers.community.postgres import PostgresContainer

    with PostgresContainer(POSTGRES_IMAGE, driver="asyncpg") as pg:
        yield pg.get_connection_url()


@pytest.fixture(scope="session")
def redis_url() -> Iterator[str]:
    from testcontainers.community.redis import RedisContainer

    with RedisContainer(REDIS_IMAGE) as rc:
        yield f"redis://{rc.get_container_host_ip()}:{rc.get_exposed_port(6379)}/0"


@pytest.fixture(scope="session")
async def legacy_schema(postgres_url: str) -> AsyncIterator[str]:
    """Crea en el contenedor las tablas legadas desde el script SQL de fixture."""
    sql = ESQUEMA_SQL.read_text(encoding="utf-8")
    engine = create_async_engine(postgres_url)
    async with engine.begin() as conn:
        for sentencia in sql.split(";"):
            if sentencia.strip():
                await conn.exec_driver_sql(sentencia)
    await engine.dispose()
    yield postgres_url


@pytest.fixture(scope="session")
def settings(legacy_schema: str, redis_url: str) -> Settings:
    valores: dict[str, Any] = {
        "DATABASE_URL": legacy_schema,
        "REDIS_URL": redis_url,
        "JWT_SIGNING_KEY": CLAVE_FICTICIA,
    }
    return Settings(_env_file=None, **valores)


@pytest.fixture
def app_settings(settings: Settings) -> Settings:
    """Settings de la app del test; un test puede sobreescribirla."""
    return settings


@pytest.fixture
async def client(app_settings: Settings) -> AsyncIterator[AsyncClient]:
    app = create_app(app_settings)
    async with (
        app.router.lifespan_context(app),
        AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac,
    ):
        ac.app = app  # type: ignore[attr-defined]
        yield ac
