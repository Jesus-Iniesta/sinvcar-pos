"""Entorno de Alembic.

Reglas (ver docs/adr/0001-alembic-y-esquema-legado.md):
- El esquema legado (tablas de Django) NO se gestiona aquí. La revisión baseline
  está vacía y solo marca el punto de partida.
- `target_metadata` es `Base.metadata`: únicamente tablas nuevas de FastAPI.
- `include_object` descarta todo objeto de una tabla que no esté en
  `Base.metadata`, así `autogenerate` nunca propone borrar ni alterar tablas
  legadas o de Django.
- La tabla de versiones se llama `fastapi_alembic_version` para no confundirse
  con nada del lado de Django.
"""

import asyncio
from functools import partial
from logging.config import fileConfig

from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import create_async_engine

from alembic import context
from app.core.config import get_settings
from app.core.db import Base, include_object_for_alembic

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Importa aquí los módulos con modelos de tablas NUEVAS (subclases de Base)
# para que se registren en Base.metadata. Nunca importes modelos legados.
target_metadata = Base.metadata

VERSION_TABLE = "fastapi_alembic_version"

include_object = partial(
    include_object_for_alembic,
    managed_tables=frozenset(target_metadata.tables),
)


def _database_url() -> str:
    return str(get_settings().DATABASE_URL)


def run_migrations_offline() -> None:
    context.configure(
        url=_database_url(),
        target_metadata=target_metadata,
        include_object=include_object,
        version_table=VERSION_TABLE,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        include_object=include_object,
        version_table=VERSION_TABLE,
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    engine = create_async_engine(_database_url())
    async with engine.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await engine.dispose()


def run_migrations_online() -> None:
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
