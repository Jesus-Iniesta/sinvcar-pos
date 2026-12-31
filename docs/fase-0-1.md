# Fase 0 y fase 1: migración strangler Django → FastAPI

Resumen de lo hecho durante la fase 0 y la fase 1 del plan
`FASE_0_1_CLAUDE_CODE.md`. Las decisiones de arquitectura están en `docs/adr/`.

## Hecho

### Fase 0: base del backend

- Backend FastAPI en `apps/api` (Python 3.12, `uv`, SQLAlchemy async + asyncpg,
  Redis, Alembic) conviviendo con Django sobre la misma base de datos.
- Configuración por variables de entorno (`app/core/config.py`), CORS equivalente
  a Django, errores con formato DRF `{"detail": ...}`/`{"error": ...}`, i18n
  español/inglés, logs JSON con `request_id` y endpoint `GET /api/v2/health`.
- Autenticación compatible con SimpleJWT: `POST /api/v2/auth/token`,
  `/auth/token/refresh`, `/auth/token/verify`, `GET /api/v2/usuarios/me` y
  `/api/v2/usuarios/mis-tareas`.
- Tres ADR: manejo de Alembic sobre el esquema legado (0001), detección del rol
  del nodo CENTRAL/TIENDA desde la base (0002) y tokens/blacklist (0003).
- Fixture SQL de esquema y datos ficticios, `make check` (Ruff, mypy, pytest) y
  workflow de CI.

### Paso 1.1–1.2: lectura migrada en FastAPI

Rutas de solo lectura bajo `/api/v2/` con paginación, filtros, búsqueda,
ordenamiento y formato de errores equivalentes a DRF:

- **Usuarios y seguridad**: `/usuarios`, `/niveles-usuario`, `/tareas`,
  `/tareas-permisos`, `/perfiles-usuario`, además de `/auth/*` y `/usuarios/me`.
- **Proveedores**: listado, detalle y `buscar_rfc`.
- **Catálogos**: clientes, conceptos de gasto, empleados, hacienda, procesos,
  gastos catálogo, almacenes de traspaso, usos de factura y formas de pago.
- **Inventario**: marcas, unidades de medida, hacienda, artículos, almacenes por
  artículo, artículos-almacén, parámetros, escalas de precios, inventario físico,
  físico-detalle, `bajo_stock`, `inactivos` y `buscar_codigo`.
- **Estadísticas**: encabezados, detalles y sus búsquedas/filtros.

### Paso 1.3: caché en Redis

- Catálogos de lectura cacheados en Redis con TTL configurable
  (`CATALOGOS_CACHE_SECONDS`, 60 s por defecto; `0` desactiva la caché).
- Tareas de usuario cacheadas con `TAREAS_CACHE_SECONDS` (300 s por defecto).

### Paso 1.4: tests de contrato Django vs FastAPI

- `apps/api/tests/contract/test_contract_api.py` levanta Django 5.2/DRF 3.15 en
  local (con `/tmp/drfcheck-venv`) y FastAPI contra la misma base Testcontainers
  PostgreSQL 18 + Redis 7, y compara JSON (normalizando URLs de `next`/`previous`).
- Resultado de la suite de contrato: **190 passed, 6 xfailed** (los `xfail` son
  divergencias deliberadas o bugs de Django documentados abajo).
- `make check` excluye los tests de contrato por defecto y queda en verde:
  **103 passed** (Ruff y mypy también sin errores).

### Paso 1.5: frontend

- Frontend movido a `apps/web` sin cambiar su comportamiento; gestionado como
  workspace npm junto con `packages/api-client` (workspaces raíz en `package.json`).
- Cliente TypeScript generado desde el OpenAPI de FastAPI en
  `packages/api-client` (`openapi-typescript` + `openapi-fetch`); el esquema
  `openapi.json` se exporta de `app.main`.
- TanStack Query añadido (`apps/web/src/app/queryClient.ts`), con `QueryClientProvider`
  en `src/main.tsx`.
- Hooks por módulo en `apps/web/src/features/<modulo>/api/queries.ts` para
  artículos, clientes, proveedores, inventario físico y estadísticas. Cada uno
  tiene fallback a las funciones Django existentes.
- Bandera por módulo para volver a Django:
  - `VITE_FASTAPI_ARTICULOS`
  - `VITE_FASTAPI_CLIENTES`
  - `VITE_FASTAPI_PROVEEDORES`
  - `VITE_FASTAPI_INVENTARIO_FISICO`
  - `VITE_FASTAPI_ESTADISTICAS`

  Vacía o `true` usa FastAPI; `false`, `0`, `off` o `django` usa Django. La URL de
  FastAPI se configura con `VITE_FASTAPI_URL` (por defecto se deriva de
  `VITE_API_URL` quitando el sufijo `/api`). Ejemplo en `apps/web/.env.example`.
- Cliente HTTP en `apps/web/src/api/fastapi.ts` con Bearer token y reintento único
  tras 401 refrescando el token.
- Pantallas convertidas a TypeScript y conectadas a los hooks en sus lecturas:
  - `ClienteSearchModal.tsx`, `ProveedorSearchModal.tsx`, `ArticuloSearchModal.tsx`.
  - `ArticuloForm.tsx` (catálogos e inventario por hooks; altas/ediciones siguen
    usando las APIs Django).
  - `InventarioFisico.tsx` (listados y detalle por hooks; guardar/eliminar sigue
    en Django).
  - `EstadisticaVentas.tsx` (listado, almacenes y detalle por hooks; acciones de
    escritura siguen en Django).
- Verificación ejecutada: `npm run web:typecheck` y `npm run web:build` pasan.
  También se hizo un smoke test en Chromium headless (`http://localhost:5173`)
  con Django + FastAPI + fixture: login, `/inventario-fisico`,
  `/estadistica-ventas`, `/articulos`, `/clientes`, `/proveedores` y los modales
  de búsqueda cargan datos desde FastAPI sin errores de consola.

### Paso 1.6: despliegue de desarrollo

- `apps/api/Dockerfile` multi-stage (builder con `uv sync --frozen --no-dev` y
  runtime `python:3.12-slim-bookworm`, usuario no root y healthcheck contra
  `/api/v2/health`), con `apps/api/.dockerignore`.
- Servicio `fastapi` añadido a `infra/compose.dev.yml`:
  - Construye `apps/api` y publica en `127.0.0.1:8001` (`SINVCAR_API_PORT`).
  - Usa PostgreSQL y Redis internos del compose (`postgres:5432`, `redis:6379`),
    esperando sus healthchecks.
  - `JWT_SIGNING_KEY` se toma de `SINVCAR_JWT_SIGNING_KEY` con un valor ficticio
    de desarrollo; debe ser igual al `SECRET_KEY` de Django para compartir tokens.
- Ejemplos de proxy (documentados, no tocan el servidor real):
  - `infra/Caddyfile.example`: `/api/v2/*` → `fastapi:8000`; resto → `django:8000`.
  - `infra/nginx.conf.example`: equivalente con `location /api/v2/` y `location /`.

Uso local:

```bash
docker compose -f infra/compose.dev.yml up -d --build
curl http://127.0.0.1:8001/api/v2/health

# Frontend (desde la raíz)
npm install
npm run web:dev
```

El contenedor FastAPI se probó con `docker build` y con `docker compose up`: el
healthcheck respondió `200` con `database: ok`, `redis: ok`.

## Rendimiento (criterio de fase 1)

Prueba sencilla con ApacheBench (`ab -n 200 -c 5`, página de 20 resultados) contra
PostgreSQL 18 + Redis 7 de `infra/compose.dev.yml`, con el fixture de contrato más
3000 artículos y 3000 registros de artículos-almacén sintéticos, Django 5.2
(`runserver --noreload`) y FastAPI en contenedor (uvicorn de la imagen):

| Endpoint | Django p95 | FastAPI p95 | Django req/s | FastAPI req/s |
| --- | ---: | ---: | ---: | ---: |
| `/inventario/articulos/` | 113 ms | 15 ms | 66.3 | 357.5 |
| `/inventario/articulos-almacen/` | 111 ms | 17 ms | 55.3 | 384.9 |

Son números de desarrollo local con `runserver`, no una medición de producción.
En esta prueba FastAPI no es peor que Django en ninguno de los dos endpoints.

## Diferencias y pendientes

### Diferencias conocidas (tests de contrato xfail)

- `inventario/fisico-detalle/<pk>/`: Django devuelve 404 por su `CompositePrimaryKey`;
  FastAPI implementa el retrieve correcto.
- `inventario/unidades-medida/?page_size=1&page=2` y
  `inventario/articulos/?page_size=1&page=2`: Django ignora `page_size` y devuelve
  404; FastAPI soporta `page_size` como pide el brief.
- `inventario/articulos/bajo_stock/`, `inactivos/` y `buscar_codigo/`: Django
  devuelve 500 por campos inexistentes; FastAPI implementa la intención.

Otras diferencias documentadas en ADR:

- Las rutas FastAPI no llevan barra final (salvo `/api/v2/proveedores/`); FastAPI
  redirige con 307, pero un preflight CORS no sigue redirecciones, así que el
  frontend debe llamar sin barra final.
- No se envía `Content-Language`; solo hay español e inglés (otros idiomas caen a
  español).
- Las blacklists de refresh de Django y FastAPI son separadas; actualmente
  `REFRESH_TOKEN_BLACKLIST=false` y el frontend sigue refrescando contra Django.
  Mover el refresh al frontend/FastAPI y activar la blacklist queda pendiente
  (ver ADR 0003).
- El login de FastAPI no acepta cuerpos multipart (415); el frontend envía JSON.
- Los cambios de tareas/permisos hechos en Django tardan hasta
  `TAREAS_CACHE_SECONDS` en reflejarse en FastAPI.
- El rol del nodo se detecta desde la base y se guarda en memoria del proceso;
  si cambia `esdplaes`, reiniciar FastAPI.

### Pendientes / limitaciones de esta fase

- Las pantallas migradas solo migraron **lecturas**; altas, ediciones, borrados y
  acciones (recalcular/cerrar estadística, guardar inventario físico, etc.) siguen
  usando Django, como corresponde al alcance de fase 1.
- `npm run web:lint` solo revisa `.js/.jsx` y hereda **80 errores** de las pantallas
  JSX copiadas sin tocar reglas nuevas de `eslint-plugin-react-hooks`
  (`set-state-in-effect`, `immutability`, etc.). Los archivos `.ts/.tsx` nuevos
  están cubiertos por `tsc` pero aún no por ESLint; conviene añadir
  `typescript-eslint` y limpiar los errores heredados en una tarea aparte.
- El smoke test de navegador se hizo con Chromium headless usando `localhost`
  (origen permitido por `CORS_ORIGINS`). Si se abre el frontend con
  `127.0.0.1:5173`, hay que agregar ese origen a `CORS_ORIGINS` o usar
  `localhost:5173`.
