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
uv run fastapi dev            # detecta app/main.py y recarga al guardar
curl localhost:8000/api/v2/health

# En producción/CI también sirve: uv run fastapi run (o uvicorn app.main:app)

# Calidad (desde apps/api o con `make check` en la raíz del repo)
make check                    # ruff check, ruff format --check, mypy y pytest
uv run pytest                 # las pruebas de integración necesitan Docker
```

## Autenticación

- `POST /api/v2/auth/token`, `/auth/token/refresh`, `/auth/token/verify`: mismo cuerpo, respuesta y
  errores que SimpleJWT. `JWT_SIGNING_KEY` debe ser el `SECRET_KEY` de Django para que los tokens
  valgan en ambos backends.
- `GET /api/v2/usuarios/me` y `GET /api/v2/usuarios/mis-tareas`.
- En otros módulos: `current_user` y `require_tarea("<ctaclave>")` de
  `app.modules.usuarios.adapters.api.deps`.
- Decisiones y riesgos (blacklist, fallos heredados): `docs/adr/0003-refresh-tokens-y-blacklist.md`.

## Base de datos

- Las tablas legadas se mapean en `app/modules/<módulo>/adapters/db/models.py` con `LegacyBase`.
  Solo se leen; el esquema lo gestiona Django.
- Para comparar los mapeos con una base real (solo lectura sobre `information_schema`):
  `uv run python -m scripts.verificar_esquema [DATABASE_URL]`.
- Alembic solo gestiona tablas nuevas (`Base`); ver `docs/adr/0001-alembic-y-esquema-legado.md`.
  `uv run alembic upgrade head` crea `fastapi_alembic_version` y aplica la baseline vacía.
- El rol del nodo (CENTRAL/TIENDA) se detecta desde `esdplaes`; ver `docs/adr/0002-rol-del-nodo.md`.

## Docker y despliegue de desarrollo

```bash
# Desde la raíz del repo: PostgreSQL, Redis y FastAPI en 127.0.0.1:8001
docker compose -f infra/compose.dev.yml up -d --build

# Solo la imagen de la API
docker build -t sinvcar-api apps/api
```

`JWT_SIGNING_KEY` debe ser igual al `SECRET_KEY` de Django para que los tokens
valgan en ambos backends. Ejemplos de proxy para `/api/v2/*` → FastAPI y resto →
Django en `infra/Caddyfile.example` e `infra/nginx.conf.example`; resumen de la
fase y diferencias conocidas en `docs/fase-0-1.md`.
