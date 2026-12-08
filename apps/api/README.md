# Sinvcar API (FastAPI)

Backend nuevo de Sinvcar. Convive con Django sobre la misma base de datos (patrón strangler):
las rutas `/api/v2/...` van a FastAPI y el resto sigue en Django.

## Desarrollo

```bash
# Servicios (desde la raíz del repo)
docker compose -f infra/compose.dev.yml up -d

# API (desde apps/api)
cp .env.example .env          # y ajusta los valores
uv sync
uv run uvicorn app.main:app --reload

# Calidad
uv run ruff check . && uv run ruff format --check .
uv run mypy
uv run pytest
```
