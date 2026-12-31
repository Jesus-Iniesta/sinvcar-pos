# Sinvcar: instrucciones para Claude Code, fases 0 y 1 de la migración

Este archivo es el brief para que Claude Code ayude a migrar Sinvcar de Django REST a FastAPI. Cubre solo la **fase 0 (base)** y la **fase 1 (endpoints de lectura)**. Léelo completo antes de empezar.

## Reglas de trabajo (obligatorias)

- **No hagas `git push`, no crees pull requests y no uses `gh`.** Jesus revisa los cambios y hace el push a mano.
- Trabaja en una rama local (por ejemplo `fase-0-1`). Haz commits locales pequeños, uno por paso de este documento, con mensajes claros en español. Si Jesus pide no hacer commits, deja los cambios sin confirmar.
- **No modifiques el esquema de la base de datos legada**: ni tablas, ni columnas, ni triggers, ni funciones SQL. En estas fases el nuevo backend solo **lee** la base existente (salvo la autenticación, que escribe lo mismo que hoy escribe Django al iniciar sesión, si aplica).
- No copies valores de `.env`, contraseñas, `SECRET_KEY` ni datos reales al repositorio, a los tests o a los mensajes de commit. Usa `.env.example` con valores ficticios.
- No inventes endpoints, campos ni reglas de negocio. Si algo no está claro en el código viejo, detente y pregunta.
- Antes de cada paso, explica en dos o tres líneas qué vas a hacer; al terminar, muestra cómo verificarlo.

## Contexto

- **Sistema actual** (`sinvcar-main`, repositorio de referencia, solo lectura): Django 5.2 + DRF 3.15 + SimpleJWT + PostgreSQL (psycopg 3), servido con Gunicorn en workers `sync`. Frontend React 19 + Vite 7 + Axios + Zustand, con Tauri 2 y Capacitor.
- **Esquema legado**: tablas con nombres abreviados (`escartic`, `esdartal`, `escusuar`, `esctarea`, `esdtarpe`, `esdplaes`…), claves de negocio `CharField` como PK, algunas PK compuestas, almacén identificado con un carácter (`aaalmacen`, `pealmacen`). Mucha lógica vive en triggers PostgreSQL (precios, `esddemin`, pre-IDocs).
- **Topología objetivo**: 1 nodo central en un VPS de Hostinger + 3 tiendas como nodos. En estas fases solo importa el central.
- **Estrategia**: patrón *strangler*. FastAPI convive con Django sobre la **misma base de datos**. Nginx/Caddy enruta `/api/v2/...` a FastAPI y todo lo demás sigue en Django. El frontend se cambia endpoint por endpoint.

## Stack decidido

| Pieza | Elección |
| --- | --- |
| Lenguaje y gestor | Python 3.12+, `uv` |
| Framework | FastAPI, Uvicorn |
| Acceso a datos | SQLAlchemy 2 async + `asyncpg` |
| Validación y esquemas | Pydantic v2, `pydantic-settings` |
| Migraciones | Alembic (solo para tablas nuevas; el esquema legado se marca como baseline y no se toca) |
| Cache | Redis (`redis.asyncio`) |
| Tests | pytest, `pytest-asyncio`, `httpx.AsyncClient`, Testcontainers (PostgreSQL y Redis reales) |
| Calidad | Ruff (lint y formato), mypy en modo estricto para `domain` y `application` |
| Frontend (solo lo necesario en fase 1) | React + Vite + TypeScript, TanStack Query, cliente generado desde OpenAPI |

## Estructura del repositorio nuevo (monorepo)

```
sinvcar/
  apps/
    api/
      app/
        main.py
        core/            # config, db (engine, sesión), seguridad (JWT, hasher), uow, errores, logging
        shared/          # paginación compatible con DRF, value objects, utilidades
        modules/
          usuarios/      # domain, application, ports, adapters/api, adapters/db
          inventario/
          catalogos/
          proveedores/
          estadisticas/
      tests/
        unit/
        integration/
        contract/        # comparación de respuestas Django vs FastAPI
      alembic/
      pyproject.toml
    web/                 # React (se crea o se mueve en fase 1)
  packages/
    api-client/          # cliente TS generado desde OpenAPI
  infra/
    compose.dev.yml      # postgres, redis, api, (opcional) django legado para tests de contrato
  db/
    legacy/              # copia de referencia de backend/sql/ y de los triggers de sincronizacion (solo lectura)
  docs/
    adr/                 # decisiones de arquitectura
```

Reglas de capas dentro de cada módulo:

1. `domain/`: entidades y reglas puras. No importa FastAPI ni SQLAlchemy.
2. `application/`: casos de uso y consultas. Depende de `domain` y de puertos (interfaces).
3. `ports/`: `Protocol` de repositorios y servicios.
4. `adapters/db/`: modelos SQLAlchemy que mapean las tablas legadas con sus nombres reales (`__tablename__ = "escartic"`, columnas con su nombre de BD) y repositorios.
5. `adapters/api/`: routers FastAPI y esquemas Pydantic de entrada/salida.

Un módulo nunca importa modelos de BD de otro módulo; si necesita datos de otro, usa un caso de uso o una consulta expuesta por ese módulo.

---

## Fase 0: base

Objetivo: esqueleto funcionando, conectado a la base legada, con autenticación compatible con la actual.

### Paso 0.1: proyecto y herramientas

- Crear `apps/api` con `uv init`, dependencias del stack y `pyproject.toml` con Ruff, mypy y pytest configurados.
- `app/core/config.py` con `pydantic-settings`: `DATABASE_URL`, `REDIS_URL`, `JWT_SIGNING_KEY`, `JWT_ALGORITHM=HS256`, `ACCESS_TOKEN_MINUTES`, `REFRESH_TOKEN_DAYS`, `NODE_ROLE` (`central`/`tienda`), `CORS_ORIGINS`.
- `.env.example` con valores ficticios. `.env` en `.gitignore`.
- `infra/compose.dev.yml` con PostgreSQL y Redis para desarrollo.

### Paso 0.2: base de datos

- `app/core/db.py`: `create_async_engine` con `asyncpg`, pool pequeño (`pool_size=10`, `max_overflow=10`), `async_sessionmaker(expire_on_commit=False)`.
- Dependencia `get_session()` que abre una `AsyncSession` por petición. Unit of Work: un caso de uso = una transacción.
- Mapear con SQLAlchemy **solo** las tablas que usan las fases 0 y 1, copiando tipos y longitudes exactos de los modelos Django (`backend/apps/*/models.py`). Respetar `db_column` y mayúsculas cuando existan (por ejemplo, `estventa` usa columnas en mayúsculas).
- Alembic: crear una revisión **baseline vacía** que representa el esquema legado. Configurar `include_object` para que `autogenerate` ignore todas las tablas legadas. No ejecutar `autogenerate` contra la base legada sin ese filtro.
- Endpoint `GET /api/v2/health` que hace `SELECT 1` en PostgreSQL y `PING` en Redis.

### Paso 0.3: autenticación compatible

Situación actual (verificar en el código antes de implementar):

- Rutas Django: `POST /api/auth/token/`, `POST /api/auth/token/refresh/`, `POST /api/auth/token/verify/` (SimpleJWT).
- SimpleJWT: `HS256`, firmado con el `SECRET_KEY` de Django, claim `user_id` = `auth_user.id`, claim `token_type` (`access`/`refresh`), access de 1 h, refresh de 7 días con rotación y blacklist (`token_blacklist_*`).
- Usuarios: existe `auth_user` de Django + `PerfilUsuario` (OneToOne con `user`, con `cusclave` y `cunivusu`) y además la tabla `escusuar` con su propio `cucontras`. **Antes de implementar, determina cuál de las dos fuentes usa hoy el login real** (revisa `usuarios/api_views.py`, `serializers.py`, `managers.py` y `frontend/src/api/axios.js`) y explícalo a Jesus.
- Las contraseñas de `auth_user` usan el hasher de Django (`pbkdf2_sha256$iteraciones$salt$hash`).

Implementar:

- `core/security.py`: verificación del formato `pbkdf2_sha256` de Django (sin depender de Django), creación y validación de JWT con PyJWT usando la **misma clave y los mismos claims** (`user_id`, `token_type`, `jti`, `exp`, `iat`), para que un token emitido por Django sea válido en FastAPI y viceversa.
- `POST /api/v2/auth/token`, `POST /api/v2/auth/token/refresh`, `POST /api/v2/auth/token/verify` con el mismo cuerpo y respuesta que SimpleJWT (`{"access": ..., "refresh": ...}`).
- Refresh tokens con rotación; registrar los revocados en Redis (clave por `jti` con TTL). Documentar en un ADR que durante la transición Django y FastAPI tienen blacklists separadas y el riesgo que implica.
- Dependencia `current_user()` que valida el access token y carga el usuario y su perfil (`cusclave`, nivel, almacén).
- Permisos de negocio: dependencia `require_tarea("<ctaclave>")` que consulta `esdtarpe` (por usuario y por nivel) y cachea el resultado en Redis unos minutos. Reproducir exactamente la lógica de `mis_tareas` y `usuarios_por_tarea` del código viejo.
- `GET /api/v2/usuarios/me` y `GET /api/v2/usuarios/mis-tareas` con la misma forma de respuesta que hoy.

### Paso 0.4: errores, logs y CORS

- Manejador de errores que devuelva `{"detail": "..."}` como DRF, con los mismos códigos HTTP (401 sin token, 403 sin permiso, 404, 400 de validación).
- Logs en JSON con id de petición. CORS desde `CORS_ORIGINS`.

### Paso 0.5: tests y CI local

- Tests unitarios del hasher (con un hash generado por Django en un fixture ficticio) y del JWT.
- Tests de integración con Testcontainers: base PostgreSQL con las tablas mínimas creadas por un script SQL de fixture (copiado de los modelos, sin datos reales).
- Script `make check` (o `uv run`) que corre Ruff, mypy y pytest.
- Workflow de GitHub Actions en `.github/workflows/api.yml` que corre lo mismo (se crea el archivo; no hagas push).

### Criterios de terminado de la fase 0

- [ ] `GET /api/v2/health` responde 200 con PostgreSQL y Redis arriba.
- [ ] Un usuario existente inicia sesión en `/api/v2/auth/token` con su contraseña actual.
- [ ] Un token emitido por Django funciona en FastAPI y un token emitido por FastAPI funciona en Django.
- [ ] `require_tarea` da los mismos permisos que el sistema actual para al menos 3 usuarios de distintos niveles.
- [ ] Ruff, mypy y pytest pasan. Ningún cambio en el esquema legado.

---

## Fase 1: endpoints de lectura

Objetivo: reimplementar en FastAPI **solo los GET** de inventario, catálogos, proveedores y estadísticas, con respuestas idénticas a Django, y cambiar el frontend para usarlos.

### Paso 1.1: paginación, filtros y formato compatibles con DRF

- Paginación `PageNumberPagination`: parámetros `page` y `page_size` (por defecto 20), respuesta `{"count", "next", "previous", "results"}` con URLs absolutas en `next`/`previous`.
- Búsqueda (`search`) y ordenamiento (`ordering`, con `-` para descendente) limitados a los campos que declara cada ViewSet en `search_fields`, `ordering_fields` y `filterset_fields`.
- Formatos: fechas `YYYY-MM-DD`, fecha-hora `YYYY-MM-DD HH:MM:SS`, decimales como los serializa DRF hoy (verificar si salen como string; DRF lo hace por defecto).
- Nombres de campos de salida iguales a los serializers actuales (`backend/apps/*/serializers.py`), incluidos campos calculados o anidados.

### Paso 1.2: endpoints a migrar

Rutas Django bajo `/api/` (ver `backend/config/api_urls.py`). En FastAPI, mismas rutas bajo `/api/v2/`. Para cada una: list y retrieve, más las acciones GET indicadas. Verifica en `api_views.py` el `url_path` real de cada acción (si no tiene `url_path`, DRF usa el nombre del método).

| Módulo | Rutas | Acciones GET adicionales |
| --- | --- | --- |
| inventario | `inventario/marcas`, `unidades-medida`, `hacienda`, `articulos`, `articulos-almacen`, `parametros`, `escalas-precios`, `fisico`, `fisico-detalle` | `bajo_stock`, `inactivos`, `buscar_codigo`, `{pk}/almacenes`, `costo_por_almacen`, `inventario-producto`, `inventario-por-almacen`, `catalogo-por-almacen`, `resumen`, `total`, `comparar-mastloc` |
| catalogos | `clientes`, `conceptos-gastos`, `empleados`, `hacienda-catalogos`, `procesos`, `gastos-catalogo`, `almacenes-traspaso`, `usos-factura`, `formas-pago-factura` | `buscar_rfc`, `buscar_clave`, `buscar_consecutivo` (según ViewSet) |
| proveedores | `proveedores` | `buscar_rfc` |
| usuarios (lectura) | `niveles-usuario`, `usuarios`, `tareas`, `tareas-permisos`, `perfiles-usuario` | `activos`, `obtener_plantilla`, `niveles_por_tarea`, `usuarios_por_tarea` (verificar método HTTP) |
| estadisticas | `estadisticas`, `estadisticas/detalles` | solo list/retrieve; `cerrar`, `recalculo` y `reasignar-precios` son POST y **no** entran en esta fase |

Fuera de alcance en fase 1: cualquier POST/PUT/PATCH/DELETE (por ejemplo `crear-marca`, `ajustar_stock`, `actualizar-stock`, `guardar-modificaciones`, `crear-almacen`, `eliminar-almacen`, `crear-proveedor`), prenotas, ventas, compras, manufactura, caja y sincronización.

Para cada endpoint:

1. Lee el ViewSet, el serializer y el queryset de Django (incluidos `select_related`, filtros por almacén del usuario y permisos).
2. Escribe una consulta en `application/queries/` usando SQLAlchemy Core o `select()` con solo las columnas necesarias. Evita N+1: usa joins explícitos.
3. Esquema Pydantic de salida con los mismos nombres de campo.
4. Router en `adapters/api/` protegido por `current_user` y, si el ViewSet lo exige, por `require_tarea`.
5. Test de contrato (paso 1.4).

### Paso 1.3: cache

- Cachear en Redis con TTL corto (30 a 120 s) solo catálogos que cambian poco: marcas, unidades, hacienda, usos y formas de pago de factura, parámetros.
- **No** cachear existencias, costos ni precios por almacén (`articulos-almacen`, `inventario-por-almacen`, etc.): los modifican triggers y Django, y FastAPI no se entera.
- Clave de caché que incluya parámetros de consulta y almacén.

### Paso 1.4: tests de contrato

- En `tests/contract/`, para cada endpoint migrado: llamar a Django (`/api/...`) y a FastAPI (`/api/v2/...`) contra la misma base de prueba con el mismo token y comparar el JSON (ignorando el host en `next`/`previous`).
- Base de prueba: datos ficticios generados con un script de fixtures, nunca un volcado de producción.
- Si Django no puede levantarse en CI, permitir correr los tests de contrato solo en local con un marcador de pytest (`-m contract`).

### Paso 1.5: frontend

- Si `apps/web` aún no existe, mover el frontend al monorepo sin cambiar su comportamiento.
- Generar el cliente TypeScript desde `/api/v2/openapi.json` en `packages/api-client` (openapi-typescript u Orval).
- Añadir TanStack Query y migrar **solo** las pantallas de lectura que usan endpoints ya migrados (por ejemplo Artículos, Inventario, Clientes, Proveedores, Estadística de ventas), creando la carpeta `features/<modulo>/api` con sus hooks.
- Una variable de entorno o bandera por módulo para volver a la API de Django si algo falla.
- Convertir a TypeScript solo los archivos que toques.

### Paso 1.6: despliegue de desarrollo

- `Dockerfile` multi-stage para `apps/api` y servicio en `infra/compose.dev.yml`.
- Ejemplo de configuración de Caddy/Nginx que enruta `/api/v2/*` a FastAPI y el resto a Django (documentarlo; no tocar el servidor real).

### Criterios de terminado de la fase 1

- [ ] Todos los endpoints de la tabla del paso 1.2 responden en `/api/v2/` con el mismo JSON que Django en los tests de contrato.
- [ ] Las pantallas de lectura migradas funcionan en el navegador contra FastAPI, con la bandera para volver a Django.
- [ ] El tiempo de respuesta p95 de `articulos` y `articulos-almacen` no es peor que en Django (medirlo con una prueba sencilla, por ejemplo `hey` o `locust`, y anotar los números).
- [ ] Ruff, mypy y pytest pasan. Ningún cambio en el esquema legado.
- [ ] Un resumen en `docs/fase-0-1.md` con lo hecho, lo pendiente y las diferencias encontradas entre Django y FastAPI.

## Cómo empezar la sesión con Claude Code

1. Abre Claude Code en la carpeta del repositorio nuevo y deja `sinvcar-main` accesible como carpeta hermana (solo lectura).
2. Pide: "Lee `FASE_0_1_CLAUDE_CODE.md` y empieza por el paso 0.1. No hagas push ni PR."
3. Revisa cada commit local antes de pasar al siguiente paso. Cuando estés conforme, haz tú el push.
