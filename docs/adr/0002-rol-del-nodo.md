# ADR 0002: Detección del rol del nodo (CENTRAL o TIENDA)

- Estado: aceptado
- Fecha: 2026-12-07

## Contexto

Django no configura el rol del nodo por variable de entorno: lo detecta desde la base
(`apps.sincronizacion.utils.detect_sync_node_role`). Busca el almacén con
`esdplaes.pealmaser = true` y compara `pemastnub` con `pealmacen`. Si falla, registra un
aviso y usa CENTRAL (`config.settings.get_sync_node_role`).

## Decisión

FastAPI replica esa lógica en `app/core/node.py`, sin la variable `NODE_ROLE`:

- Igual → CENTRAL; distinto → TIENDA. Ninguno o varios maestros, o `pemastnub` vacío,
  son configuración inválida.
- Ante cualquier error se usa CENTRAL con un aviso en el log, como Django.
- El rol detectado con éxito se guarda en memoria del proceso. El valor por defecto
  (CENTRAL tras un error) no se guarda, para reintentar en la siguiente llamada.
- La consulta usa SQL directo para que `core` no importe modelos del módulo inventario.

## Consecuencias

- Una sola fuente de verdad para ambos backends.
- Si se cambia el almacén maestro en `esdplaes`, hay que reiniciar FastAPI para que tome
  el nuevo rol. Django lo vuelve a consultar en cada llamada.
- `GET /api/v2/health` expone el rol detectado (`node_role`).
