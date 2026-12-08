# ADR 0001: Alembic y el esquema legado

- Estado: aceptado
- Fecha: 2026-12-07

## Contexto

FastAPI comparte la base de datos con Django durante la migración (patrón strangler).
El esquema legado lo crean y modifican las migraciones de Django y los scripts de
`backend/sql/` (triggers, funciones, procedimientos). Si Alembic ejecuta
`autogenerate` contra esa base, ve cientos de tablas que no conoce y propone
borrarlas o alterarlas.

## Decisión

- Dos bases declarativas en `app/core/db.py`:
  - `LegacyBase`: tablas legadas mapeadas solo para leer. Nunca se usa en Alembic.
  - `Base`: tablas nuevas de FastAPI. Es el `target_metadata` de Alembic.
- Revisión `0001_baseline` vacía: marca el esquema legado como punto de partida.
- `include_object` deja pasar solo objetos de tablas declaradas en `Base.metadata`.
  Todo lo demás (tablas legadas, `auth_*`, `django_*`, `token_blacklist_*`…) se ignora.
- La tabla de versiones es `fastapi_alembic_version`, distinta de cualquier tabla de Django.
- Los mapeos legados copian tipos, longitudes y nulabilidad de `backend/apps/*/models.py`.
  `apps/api/scripts/verificar_esquema.py` los compara con una base real en modo solo lectura.

## Consecuencias

- Crear tablas nuevas es seguro con `alembic revision --autogenerate`.
- Un cambio en el esquema legado se sigue haciendo con migraciones de Django. Después se
  actualiza el mapeo de `LegacyBase` a mano y se vuelve a correr `verificar_esquema.py`.
- `alembic upgrade` crea `fastapi_alembic_version` en la base compartida. Es una tabla
  nueva y no altera el esquema legado.
