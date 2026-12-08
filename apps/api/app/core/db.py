"""Acceso a PostgreSQL con SQLAlchemy 2 async + asyncpg.

Hay dos bases declarativas con metadatos separados:

- `LegacyBase`: tablas del esquema legado (las crea y modifica Django). Solo se
  leen; Alembic nunca las toca.
- `Base`: tablas nuevas propias de FastAPI. Son las únicas que gestiona Alembic.
"""

from collections.abc import AsyncIterator

from fastapi import Request
from sqlalchemy import MetaData
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import Settings

NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class LegacyBase(DeclarativeBase):
    """Base para mapear tablas legadas. No se usa para crear ni migrar tablas."""

    metadata = MetaData()


class Base(DeclarativeBase):
    """Base para tablas nuevas de FastAPI (gestionadas por Alembic)."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


def create_engine(settings: Settings) -> AsyncEngine:
    return create_async_engine(
        str(settings.DATABASE_URL),
        pool_size=10,
        max_overflow=10,
        pool_pre_ping=True,
        # Django con USE_TZ=True fija la zona horaria de la conexión en UTC.
        # Se replica para que funciones como now()::date den el mismo resultado.
        connect_args={"server_settings": {"timezone": "UTC"}},
    )


def create_sessionmaker(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, expire_on_commit=False, autoflush=False)


async def get_session(request: Request) -> AsyncIterator[AsyncSession]:
    """Dependencia FastAPI: una `AsyncSession` por petición.

    La transacción la abre el caso de uso con `UnitOfWork` (o, en consultas de
    solo lectura, la autoabre SQLAlchemy y se descarta al cerrar la sesión).
    """
    sessionmaker: async_sessionmaker[AsyncSession] = request.app.state.sessionmaker
    async with sessionmaker() as session:
        yield session


def include_object_for_alembic(
    obj: object,
    name: str | None,
    type_: str,
    reflected: bool,
    compare_to: object | None,
    *,
    managed_tables: frozenset[str],
) -> bool:
    """Filtro `include_object` de Alembic.

    Solo deja pasar objetos de tablas declaradas en `Base.metadata`. Así
    `autogenerate` ignora todas las tablas legadas y las de Django (auth_*,
    django_*, token_blacklist_*…) y nunca propone borrarlas ni alterarlas.
    """
    if type_ == "table":
        table_name = name
    else:
        table = getattr(obj, "table", None)
        table_name = getattr(table, "name", None)
    return table_name in managed_tables
