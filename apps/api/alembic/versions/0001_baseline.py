"""Baseline: esquema legado de Django.

Revisión vacía a propósito. Representa el esquema que ya existe en la base
(tablas, triggers y funciones creados por Django y por backend/sql/). Alembic no
crea, altera ni borra nada del esquema legado; las revisiones siguientes solo
añaden tablas nuevas de FastAPI.

Revision ID: 0001_baseline
Revises:
Create Date: 2026-12-07
"""

from collections.abc import Sequence

revision: str = "0001_baseline"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
