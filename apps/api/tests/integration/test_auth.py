"""Autenticación compatible con Django: login, refresh, verify, me, mis-tareas y permisos."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime
from typing import Any

import jwt
import pytest
from fastapi import Depends, FastAPI
from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine

from app.core.config import Settings
from app.core.security import PBKDF2_ITERATIONS
from app.modules.usuarios.adapters.api.deps import require_tarea
from tests.fixtures import django_ref as ref

pytestmark = pytest.mark.integration

FECULT = datetime(2026, 12, 8, 3, 4, 5, tzinfo=UTC)  # 2026-12-07 21:04:05 en CDMX
ES = {"Accept-Language": "es-MX,es;q=0.9"}


@pytest.fixture
async def engine(settings: Settings) -> AsyncIterator[AsyncEngine]:
    eng = create_async_engine(str(settings.DATABASE_URL))
    yield eng
    await eng.dispose()


async def _sql(engine: AsyncEngine, sql: str, **params: Any) -> list[Any]:
    async with engine.begin() as conn:
        result = await conn.execute(text(sql), params)
        return list(result) if result.returns_rows else []


@pytest.fixture(autouse=True)
async def datos(engine: AsyncEngine, client: AsyncClient) -> None:
    """Datos ficticios: niveles, tareas, usuarios de escusuar y permisos."""
    await client.app.state.redis.flushdb()  # type: ignore[attr-defined]
    async with engine.begin() as conn:
        await conn.execute(
            text(
                "TRUNCATE usuarios_perfilusuario, auth_user, esdtarpe, escusuar, esctarea, "
                "escnivus RESTART IDENTITY CASCADE"
            )
        )
        await conn.execute(
            text("INSERT INTO escnivus VALUES ('01', 'CAJERO'), ('05', 'ADMINISTRADOR')")
        )
        await conn.execute(
            text(
                "INSERT INTO esctarea VALUES "
                "('001', 'Ventas', 'VENTAS', 'abrir', NULL, false, true, false),"
                "('002', 'Compras', NULL, NULL, NULL, true, false, true)"
            )
        )
        usuarios = [
            # cusclave, usuario, contraseña, nivel, nombre, apellido, email, almacén, activo
            ("000000", "PLANTILLA", "x", None, "", "", "plantilla@x.test", "A", False),
            ("000001", "ana", ref.HASH_SHA256_1000, "05", "Ana", "Uno", "ana@x.test", "B", True),
            ("000002", "beto", "Texto-Plano-2", None, "Beto", "", "beto@x.test", "A", True),
            (
                "000003",
                "carla",
                ref.HASH_SHA256_1000,
                "01",
                "Carla",
                "",
                "carla@x.test",
                "C",
                False,
            ),
        ]
        for u in usuarios:
            await conn.execute(
                text(
                    "INSERT INTO escusuar (cusclave, cususuario, cucontras, cunivusu_id, cusnombre,"
                    " cusapelli, cusemail, cusalmace, custelef, cusactivo, cusfecing, cusfecult)"
                    " VALUES (:c, :u, :p, :n, :nom, :ape, :e, :a, NULL, :act, now(), :f)"
                ),
                dict(zip(["c", "u", "p", "n", "nom", "ape", "e", "a", "act"], u, strict=True))
                | {"f": FECULT if u[0] == "000001" else None},
            )
        await conn.execute(
            text(
                "INSERT INTO esdtarpe (tpconstar_id, tpconsniv_id, tpconsusu_id, tppermiso) VALUES"
                " ('001', '05', '000001', true), ('002', '05', '000001', false),"
                " ('002', '05', '000000', true)"
            )
        )
        # Cuenta solo de Django (como un superusuario creado con createsuperuser).
        await conn.execute(
            text(
                "INSERT INTO auth_user (password, is_superuser, username, first_name, last_name,"
                " email, is_staff, is_active, date_joined)"
                " VALUES (:p, true, 'admin', '', '', '', true, true, now())"
            ),
            {"p": ref.HASH_SHA1_1000},
        )


async def _login(client: AsyncClient, username: str, password: str) -> Any:
    return await client.post(
        "/api/v2/auth/token", json={"username": username, "password": password}, headers=ES
    )


def _bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}", **ES}


def _payload(token: str) -> dict[str, Any]:
    return jwt.decode(token, ref.CLAVE_FICTICIA, algorithms=["HS256"])


# -- login -----------------------------------------------------------------------


async def test_login_escusuar_sincroniza_auth_user_y_perfil(
    client: AsyncClient, engine: AsyncEngine
) -> None:
    resp = await _login(client, "ANA", ref.PASSWORD)  # usuario sin distinguir mayúsculas
    assert resp.status_code == 200
    assert list(resp.json()) == ["refresh", "access"]

    [cuenta] = await _sql(
        engine,
        "SELECT id, username, password, is_active, last_login, email, first_name,"
        " last_name, is_superuser, is_staff FROM auth_user WHERE username = 'ana'",
    )
    assert cuenta.password == ref.HASH_SHA256_1000  # copia el hash de escusuar tal cual
    assert (cuenta.email, cuenta.first_name, cuenta.last_name) == ("ana@x.test", "Ana", "Uno")
    assert (cuenta.is_active, cuenta.is_superuser, cuenta.is_staff) == (True, False, False)
    assert cuenta.last_login is not None

    access = _payload(resp.json()["access"])
    refresh = _payload(resp.json()["refresh"])
    assert access["user_id"] == refresh["user_id"] == cuenta.id
    assert (access["token_type"], refresh["token_type"]) == ("access", "refresh")

    [perfil] = await _sql(
        engine, "SELECT user_id, cusclave, cunivusu_id, cusfecult FROM usuarios_perfilusuario"
    )
    assert (perfil.user_id, perfil.cusclave, perfil.cunivusu_id) == (cuenta.id, "000001", "05")

    # Segundo login: no duplica cuenta ni perfil.
    assert (await _login(client, "ana", ref.PASSWORD)).status_code == 200
    assert len(await _sql(engine, "SELECT 1 FROM auth_user WHERE username = 'ana'")) == 1
    assert len(await _sql(engine, "SELECT 1 FROM usuarios_perfilusuario")) == 1


async def test_login_texto_plano_rehashea_cucontras(
    client: AsyncClient, engine: AsyncEngine
) -> None:
    assert (await _login(client, "beto", "Texto-Plano-2")).status_code == 200
    [fila] = await _sql(engine, "SELECT cucontras FROM escusuar WHERE cusclave = '000002'")
    assert fila.cucontras.startswith(f"pbkdf2_sha256${PBKDF2_ITERATIONS}$")
    [cuenta] = await _sql(engine, "SELECT password FROM auth_user WHERE username = 'beto'")
    assert cuenta.password == fila.cucontras
    # Con el hash nuevo sigue entrando.
    assert (await _login(client, "beto", "Texto-Plano-2")).status_code == 200


async def test_login_cuenta_solo_django_rehashea_si_hace_falta(
    client: AsyncClient, engine: AsyncEngine
) -> None:
    assert (await _login(client, "admin", ref.PASSWORD)).status_code == 200
    [cuenta] = await _sql(engine, "SELECT password FROM auth_user WHERE username = 'admin'")
    assert cuenta.password.startswith(f"pbkdf2_sha256${PBKDF2_ITERATIONS}$")


@pytest.mark.parametrize(
    ("username", "password"),
    [("ana", "mala"), ("carla", ref.PASSWORD), ("nadie", "x"), ("Admin", ref.PASSWORD)],
)
async def test_login_rechazado(client: AsyncClient, username: str, password: str) -> None:
    resp = await _login(client, username, password)
    assert resp.status_code == 401
    assert resp.json() == {"detail": "La combinación de credenciales no tiene una cuenta activa"}
    assert resp.headers["www-authenticate"] == 'Bearer realm="api"'


async def test_login_errores_de_validacion_como_drf(client: AsyncClient) -> None:
    resp = await client.post("/api/v2/auth/token", json={}, headers=ES)
    assert resp.status_code == 400
    assert resp.json() == {
        "username": ["Este campo es requerido."],
        "password": ["Este campo es requerido."],
    }
    resp = await client.post(
        "/api/v2/auth/token", content=b"{x", headers={"Content-Type": "application/json"}
    )
    assert resp.status_code == 400
    assert resp.json() == {
        "detail": "JSON parse error - Expecting property name enclosed in double quotes:"
        " line 1 column 2 (char 1)"
    }
    resp = await client.post(
        "/api/v2/auth/token",
        json={"username": "ana", "password": "mala"},
        headers={"Accept-Language": "en-US,en;q=0.9"},
    )
    assert resp.json() == {"detail": "No active account found with the given credentials"}


# -- refresh y verify ------------------------------------------------------------


async def test_refresh_rota_sin_revocar_como_django(client: AsyncClient) -> None:
    tokens = (await _login(client, "ana", ref.PASSWORD)).json()
    resp = await client.post("/api/v2/auth/token/refresh", json={"refresh": tokens["refresh"]})
    assert resp.status_code == 200
    assert list(resp.json()) == ["access", "refresh"]
    nuevo = _payload(resp.json()["refresh"])
    assert nuevo["jti"] != _payload(tokens["refresh"])["jti"]
    assert _payload(resp.json()["access"])["iat"] == _payload(tokens["refresh"])["iat"]
    # Sin blacklist el refresh viejo sigue sirviendo (el frontend lo reutiliza).
    otra = await client.post("/api/v2/auth/token/refresh", json={"refresh": tokens["refresh"]})
    assert otra.status_code == 200


async def test_refresh_errores(client: AsyncClient) -> None:
    tokens = (await _login(client, "ana", ref.PASSWORD)).json()
    resp = await client.post(
        "/api/v2/auth/token/refresh", json={"refresh": tokens["access"]}, headers=ES
    )
    assert resp.status_code == 401
    assert resp.json() == {"detail": "El token tiene un tipo incorrecto", "code": "token_not_valid"}
    resp = await client.post("/api/v2/auth/token/refresh", json={"refresh": "abc"}, headers=ES)
    assert resp.json() == {
        "detail": "El token es inválido o ha expirado",
        "code": "token_not_valid",
    }
    # Token de Django para user_id=42, que no existe.
    resp = await client.post("/api/v2/auth/token/refresh", json={"refresh": ref.DJANGO_REFRESH})
    assert resp.status_code == 401
    assert resp.json() == {"detail": "No active account found for the given token."}


async def test_verify(client: AsyncClient) -> None:
    tokens = (await _login(client, "ana", ref.PASSWORD)).json()
    for token in (tokens["access"], tokens["refresh"], ref.DJANGO_ACCESS):
        resp = await client.post("/api/v2/auth/token/verify", json={"token": token})
        assert (resp.status_code, resp.json()) == (200, {})
    resp = await client.post("/api/v2/auth/token/verify", json={"token": "abc"}, headers=ES)
    assert resp.status_code == 401
    assert resp.json() == {
        "detail": "El token es inválido o ha expirado",
        "code": "token_not_valid",
    }


class TestConBlacklist:
    @pytest.fixture
    def app_settings(self, settings: Settings) -> Settings:
        return settings.model_copy(update={"REFRESH_TOKEN_BLACKLIST": True})

    async def test_refresh_rotado_queda_revocado(self, client: AsyncClient) -> None:
        tokens = (await _login(client, "ana", ref.PASSWORD)).json()
        primero = await client.post(
            "/api/v2/auth/token/refresh", json={"refresh": tokens["refresh"]}
        )
        assert primero.status_code == 200
        repetido = await client.post(
            "/api/v2/auth/token/refresh", json={"refresh": tokens["refresh"]}, headers=ES
        )
        assert repetido.status_code == 401
        assert repetido.json() == {
            "detail": "El token está en lista negra",
            "code": "token_not_valid",
        }
        verify = await client.post("/api/v2/auth/token/verify", json={"token": tokens["refresh"]})
        assert verify.status_code == 400
        assert verify.json() == {"non_field_errors": ["Token is blacklisted"]}
        siguiente = await client.post(
            "/api/v2/auth/token/refresh", json={"refresh": primero.json()["refresh"]}
        )
        assert siguiente.status_code == 200


# -- current_user, me y mis-tareas -----------------------------------------------


async def test_me_como_usuario_serializer(client: AsyncClient) -> None:
    tokens = (await _login(client, "ana", ref.PASSWORD)).json()
    resp = await client.get("/api/v2/usuarios/me", headers=_bearer(tokens["access"]))
    assert resp.status_code == 200
    assert resp.json() == {
        "usuclave": "000001",
        "usuusuar": "ana",
        "codnive": "05",
        "usunombr": "Ana",
        "usuapell": "Uno",
        "usuemail": "ana@x.test",
        "usualmac": "B",
        "usutelef": None,
        "usuactiv": True,
        "usuultac": "2026-12-07 21:04:05",
        "nivel_nombre": "ADMINISTRADOR",
    }
    assert list(resp.json()) == list(resp.json().keys())


async def test_me_sin_nivel_omite_nivel_nombre(client: AsyncClient) -> None:
    tokens = (await _login(client, "beto", "Texto-Plano-2")).json()
    resp = await client.get("/api/v2/usuarios/me", headers=_bearer(tokens["access"]))
    assert "nivel_nombre" not in resp.json()
    assert resp.json()["codnive"] is None


async def test_me_cuenta_sin_escusuar_404(client: AsyncClient) -> None:
    tokens = (await _login(client, "admin", ref.PASSWORD)).json()
    resp = await client.get("/api/v2/usuarios/me", headers=_bearer(tokens["access"]))
    assert resp.status_code == 404
    assert resp.json() == {"error": "Usuario no encontrado en el sistema"}


async def test_mis_tareas(client: AsyncClient) -> None:
    tokens = (await _login(client, "ana", ref.PASSWORD)).json()
    resp = await client.get("/api/v2/usuarios/mis-tareas", headers=_bearer(tokens["access"]))
    assert resp.status_code == 200
    assert resp.json() == [
        {
            "tpconsec": 1,
            "codtare": "001",
            "codusu": "000001",
            "codnive": "05",
            "tppermis": True,
            "tarea_nombre": "Ventas",
            "usuario_nombre": "Ana",
            "tarinter": "VENTAS",
            "ctacomando": "abrir",
            "ctamodal": False,
            "ctaedicio": True,
            "ctaconsul": False,
        }
    ]


@pytest.mark.parametrize(
    ("authorization", "esperado"),
    [
        (None, {"detail": "Las credenciales de autenticación no se proveyeron."}),
        ("Basic abc", {"detail": "Las credenciales de autenticación no se proveyeron."}),
        (
            "Bearer a b",
            {
                "detail": "El encabezado 'Authorization' debe contener valores delimitados"
                " por espacios",
                "code": "bad_authorization_header",
            },
        ),
        (
            "Bearer abc",
            {
                "detail": "El token dado no es valido para ningun tipo de token",
                "code": "token_not_valid",
                "messages": [
                    {
                        "token_class": "AccessToken",
                        "token_type": "access",
                        "message": "El token es inválido o ha expirado",
                    }
                ],
            },
        ),
        (
            f"Bearer {ref.DJANGO_ACCESS}",
            {"detail": "Usuario no encontrado", "code": "user_not_found"},
        ),
    ],
)
async def test_errores_401_como_simplejwt(
    client: AsyncClient, authorization: str | None, esperado: dict[str, Any]
) -> None:
    headers = dict(ES)
    if authorization:
        headers["Authorization"] = authorization
    resp = await client.get("/api/v2/usuarios/me", headers=headers)
    assert resp.status_code == 401
    assert resp.json() == esperado
    assert resp.headers["www-authenticate"] == 'Bearer realm="api"'


async def test_refresh_como_access_y_usuario_inactivo(
    client: AsyncClient, engine: AsyncEngine
) -> None:
    tokens = (await _login(client, "ana", ref.PASSWORD)).json()
    resp = await client.get("/api/v2/usuarios/me", headers=_bearer(tokens["refresh"]))
    assert resp.json()["messages"][0]["message"] == "El token tiene un tipo incorrecto"
    await _sql(engine, "UPDATE auth_user SET is_active = false WHERE username = 'ana'")
    resp = await client.get("/api/v2/usuarios/me", headers=_bearer(tokens["access"]))
    assert resp.json() == {"detail": "El usuario está inactivo", "code": "user_inactive"}


# -- require_tarea ---------------------------------------------------------------


async def test_require_tarea_y_cache(client: AsyncClient, engine: AsyncEngine) -> None:
    app: FastAPI = client.app  # type: ignore[attr-defined]

    for tarea in ("001", "002"):
        app.add_api_route(
            f"/api/v2/_tarea/{tarea}",
            lambda: {"ok": True},
            dependencies=[Depends(require_tarea(tarea))],
        )

    ana = (await _login(client, "ana", ref.PASSWORD)).json()["access"]
    admin = (await _login(client, "admin", ref.PASSWORD)).json()["access"]

    assert (await client.get("/api/v2/_tarea/001", headers=_bearer(ana))).status_code == 200
    # 002 tiene tppermiso=false para ana (la plantilla '000000' no cuenta).
    negado = await client.get("/api/v2/_tarea/002", headers=_bearer(ana))
    assert negado.status_code == 403
    assert negado.json() == {"detail": "Usted no tiene permiso para realizar esta acción."}
    # Cuenta sin escusuar: sin tareas.
    assert (await client.get("/api/v2/_tarea/001", headers=_bearer(admin))).status_code == 403
    # Sin token: 401 antes que 403.
    assert (await client.get("/api/v2/_tarea/001")).status_code == 401

    # Cambio hecho "desde Django": no se ve hasta que expira la caché.
    await _sql(engine, "UPDATE esdtarpe SET tppermiso = true WHERE tpconsusu_id = '000001'")
    assert (await client.get("/api/v2/_tarea/002", headers=_bearer(ana))).status_code == 403
    await app.state.redis.flushdb()
    assert (await client.get("/api/v2/_tarea/002", headers=_bearer(ana))).status_code == 200


# -- comportamientos heredados de Django (se replican a propósito) ---------------


async def test_legado_contrasena_vieja_sigue_entrando_por_auth_user(
    client: AsyncClient, engine: AsyncEngine
) -> None:
    """Tras cambiar cucontras en escusuar, la copia vieja en auth_user sigue valiendo.

    CustomAuthenticationBackend falla con la contraseña vieja, pero ModelBackend la
    acepta contra auth_user, que solo se sincroniza en un login correcto. Django
    hace lo mismo hoy; ver docs/adr/0003-refresh-tokens-y-blacklist.md.
    """
    assert (await _login(client, "ana", ref.PASSWORD)).status_code == 200
    await _sql(
        engine,
        "UPDATE escusuar SET cucontras = :h WHERE cusclave = '000001'",
        h=ref.HASH_SALT_CORTA.replace("salcorta", "otrasal1"),  # otra contraseña
    )
    assert (await _login(client, "ana", ref.PASSWORD)).status_code == 200


async def test_legado_usuario_desactivado_en_escusuar_sigue_entrando(
    client: AsyncClient, engine: AsyncEngine
) -> None:
    """Desactivar en escusuar no desactiva auth_user: ModelBackend lo deja entrar."""
    assert (await _login(client, "ana", ref.PASSWORD)).status_code == 200
    await _sql(engine, "UPDATE escusuar SET cusactivo = false WHERE cusclave = '000001'")
    assert (await _login(client, "ana", ref.PASSWORD)).status_code == 200
