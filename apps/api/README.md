# Sinvcar API (FastAPI)

Backend nuevo de Sinvcar. Convive con Django sobre la misma base de datos (patrón strangler):
las rutas `/api/v2/...` van a FastAPI y el resto sigue en Django.

## Desarrollo

```bash
# Servicios (desde la raíz del repo): PostgreSQL 18 en el puerto 55432 y Redis 7 en el 56379
docker compose -f infra/compose.dev.yml up -d

# API (desde apps/api)
cp .env.example .env          # y ajusta los valores
uv sync
uv run uvicorn app.main:app --reload
curl localhost:8000/api/v2/health

# Calidad
uv run ruff check . && uv run ruff format --check .
uv run mypy
uv run pytest                 # las pruebas de integración necesitan Docker
```

## Base de datos

- Las tablas legadas se mapean en `app/modules/<módulo>/adapters/db/models.py` con `LegacyBase`.
  Solo se leen; el esquema lo gestiona Django.
- Para comparar los mapeos con una base real (solo lectura sobre `information_schema`):
  `uv run python -m scripts.verificar_esquema [DATABASE_URL]`.
- Alembic solo gestiona tablas nuevas (`Base`); ver `docs/adr/0001-alembic-y-esquema-legado.md`.
  `uv run alembic upgrade head` crea `fastapi_alembic_version` y aplica la baseline vacía.
- El rol del nodo (CENTRAL/TIENDA) se detecta desde `esdplaes`; ver `docs/adr/0002-rol-del-nodo.md`.
