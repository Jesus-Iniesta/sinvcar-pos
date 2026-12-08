"""Compara los mapeos de LegacyBase con el esquema real de una base PostgreSQL.

Solo lee information_schema dentro de una transacción READ ONLY: no consulta
datos ni modifica nada.

Uso (desde apps/api):
    uv run python -m scripts.verificar_esquema
    uv run python -m scripts.verificar_esquema "postgresql+asyncpg://usuario@host:5432/base"

Sin argumento usa DATABASE_URL de la configuración (.env).
"""

import asyncio
import importlib
import sys

from sqlalchemy import DateTime, Numeric, String, text
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy.types import TypeEngine

from app.core.config import get_settings
from app.core.db import LegacyBase

MODULOS = ["catalogos", "estadisticas", "inventario", "proveedores", "usuarios"]

COLUMNAS_SQL = text(
    """
    SELECT table_name, column_name, data_type, is_nullable,
           character_maximum_length, numeric_precision, numeric_scale
    FROM information_schema.columns
    WHERE table_schema = current_schema() AND table_name = ANY(:tablas)
    """
)

# __visit_name__ de cada tipo SQLAlchemy -> data_type de information_schema
TIPOS_PG = {
    "string": "character varying",
    "text": "text",
    "numeric": "numeric",
    "boolean": "boolean",
    "date": "date",
    "integer": "integer",
    "big_integer": "bigint",
    "small_integer": "smallint",
}


def _tipo_esperado(tipo: TypeEngine[object]) -> str:
    if isinstance(tipo, DateTime):
        return "timestamp with time zone" if tipo.timezone else "timestamp without time zone"
    return TIPOS_PG.get(tipo.__visit_name__, f"desconocido: {tipo.__visit_name__}")


async def main(url: str) -> int:
    for modulo in MODULOS:
        importlib.import_module(f"app.modules.{modulo}.adapters.db.models")
    tablas = LegacyBase.metadata.tables

    engine = create_async_engine(url)
    async with engine.connect() as conn:
        await conn.execute(text("SET TRANSACTION READ ONLY"))
        filas = (await conn.execute(COLUMNAS_SQL, {"tablas": list(tablas)})).all()
    await engine.dispose()

    reales: dict[str, dict[str, tuple[str, bool, int | None, int | None, int | None]]] = {}
    for t, c, tipo, nulo, largo, prec, escala in filas:
        reales.setdefault(t, {})[c] = (tipo, nulo == "YES", largo, prec, escala)

    problemas: list[str] = []
    for nombre, tabla in sorted(tablas.items()):
        if nombre not in reales:
            problemas.append(f"{nombre}: la tabla no existe en la base")
            continue
        columnas_db = reales[nombre]
        for col in tabla.c:
            if col.name not in columnas_db:
                problemas.append(f"{nombre}.{col.name}: no existe en la base")
                continue
            tipo, nulo, largo, prec, escala = columnas_db[col.name]
            esperado = _tipo_esperado(col.type)
            if tipo != esperado:
                problemas.append(f"{nombre}.{col.name}: tipo {tipo!r}, mapeo {esperado!r}")
            if not col.primary_key and nulo != col.nullable:
                problemas.append(f"{nombre}.{col.name}: nullable {nulo}, mapeo {col.nullable}")
            if isinstance(col.type, String) and col.type.length and largo != col.type.length:
                problemas.append(f"{nombre}.{col.name}: longitud {largo}, mapeo {col.type.length}")
            if isinstance(col.type, Numeric) and (prec, escala) != (
                col.type.precision,
                col.type.scale,
            ):
                problemas.append(
                    f"{nombre}.{col.name}: numeric({prec},{escala}), "
                    f"mapeo numeric({col.type.precision},{col.type.scale})"
                )
        sobrantes = set(columnas_db) - {c.name for c in tabla.c}
        for c in sorted(sobrantes):
            problemas.append(f"{nombre}.{c}: existe en la base pero no está mapeada")

    for p in problemas:
        print(p)
    print(f"{len(tablas)} tablas revisadas, {len(problemas)} diferencias.")
    return 1 if problemas else 0


if __name__ == "__main__":
    destino = sys.argv[1] if len(sys.argv) > 1 else str(get_settings().DATABASE_URL)
    sys.exit(asyncio.run(main(destino)))
