# ADR 0003: Autenticación compatible, refresh tokens y blacklist

- Estado: aceptado
- Fecha: 2026-12-08

## Contexto

Durante la transición, Django (`/api/...`) y FastAPI (`/api/v2/...`) atienden al mismo
frontend sobre la misma base. Lo que hace hoy Django (verificado en sinvcar-main con
Django 5.2, DRF 3.15.2 y SimpleJWT 5.4.0):

- **Login** (`CustomAuthenticationBackend` y después `ModelBackend`):
  - La fuente real es `escusuar`: busca el usuario sin distinguir mayúsculas, exige
    `cusactivo` y compara con `cucontras`. Si `cucontras` está en texto plano y coincide,
    lo convierte a hash.
  - En cada login correcto copia el hash y `is_active` a `auth_user` (con
    `get_or_create` por `username`).
  - La primera vez crea `usuarios_perfilusuario` y luego no lo actualiza.
  - Si falla, prueba `ModelBackend` contra `auth_user`.
  - El JWT lleva `user_id = auth_user.id`, y el login actualiza `last_login`.
- **JWT:** HS256 con el `SECRET_KEY`; access de 1 h y refresh de 7 días con
  `ROTATE_REFRESH_TOKENS=True`.
- **Sin blacklist:** `BLACKLIST_AFTER_ROTATION=True`, pero la app
  `rest_framework_simplejwt.token_blacklist` no está en `INSTALLED_APPS`. Al refrescar se
  emite un refresh nuevo y el viejo sigue valiendo hasta que caduca.
- **El frontend descarta el refresh rotado:** `frontend/src/api/axios.js` solo guarda el
  `access` nuevo y vuelve a usar el refresh del login.
- **Idioma de los mensajes:** con `LANGUAGE_CODE='es-mx'` y `LocaleMiddleware`, los errores
  salen en español por defecto y en inglés si `Accept-Language` lo pide. El frontend
  muestra `detail` al usuario.

## Decisión

1. FastAPI replica el login, incluidas sus escrituras: rehash de texto plano,
   `auth_user`, perfil y `last_login`. Se replican también la rotación, los claims y su
   orden, y los mismos cuerpos y códigos de error en español y en inglés. Un token de
   cualquiera de los dos backends vale en el otro.
2. `current_user` carga `auth_user` por `user_id`. La clave, el nivel y el almacén
   salen de `escusuar` (por `username`), no de `PerfilUsuario`, que puede estar
   desactualizado.
3. La revocación de refresh tokens en Redis (clave `sinvcar:jwt:revocado:<jti>` con TTL
   hasta `exp`) está implementada, pero desactivada: `REFRESH_TOKEN_BLACKLIST=false`.
   Se activará en el paso 1.5, cuando el frontend guarde el refresh rotado.
4. `require_tarea(ctaclave)` usa la misma regla que `mis_tareas`: un permiso en
   `esdtarpe` del propio usuario con `tppermiso=true`, sin filtrar por nivel y nunca la
   plantilla `000000`. Se cachea en Redis `TAREAS_CACHE_SECONDS` (300 s por defecto).
   Django no exige tareas en ningún endpoint de la API, así que no se aplica a los GET
   de la fase 1.
5. Rutas: las del brief, sin barra final: `/api/v2/auth/token`, `.../refresh`,
   `.../verify`, `/api/v2/usuarios/me` y `/api/v2/usuarios/mis-tareas` (en Django es
   `/api/tareas-permisos/mis_tareas/`).

## Riesgos y consecuencias

- **Blacklists separadas.** Si se activa la blacklist en FastAPI, un refresh revocado ahí
  sigue sirviendo en `/api/auth/token/refresh/` de Django, y al revés. Mientras ambos
  backends acepten refresh, revocar en uno no garantiza cerrar la sesión. Mitigación:
  mover el refresh solo a `/api/v2` en el paso 1.5, o instalar la blacklist en Django
  y consultarla desde FastAPI.
- **Mientras la blacklist esté desactivada**, un refresh robado vale hasta 7 días, igual
  que hoy en Django.
- **Fallos heredados de Django que se replican** (tests `test_legado_*`):
  - Tras cambiar `cucontras` en escusuar, la contraseña vieja sigue entrando por
    `ModelBackend`, porque la copia de `auth_user` solo se actualiza en un login correcto.
  - Un usuario desactivado en escusuar (`cusactivo=false`) sigue entrando si su
    `auth_user` sigue activo.
  - Corregirlos cambia reglas de negocio: hay que decidirlo y hacerlo en los dos backends.
- **Diferencias conocidas con Django:**
  - Un refresh con un `user_id` que no existe da 401 en FastAPI; en Django da 500.
  - Idiomas distintos de español e inglés responden en español.
  - No se envía la cabecera `Content-Language`.
  - Hashers distintos de PBKDF2 (argon2, bcrypt, scrypt) no se verifican.
  - Los cuerpos multipart responden 415.
  - Las rutas no tienen barra final. FastAPI redirige `/ruta/` a `/ruta` con 307, pero
    la petición previa de CORS no sigue redirecciones: el frontend debe llamar sin barra.
- Las tareas cambiadas desde Django tardan hasta `TAREAS_CACHE_SECONDS` en verse en
  FastAPI.
