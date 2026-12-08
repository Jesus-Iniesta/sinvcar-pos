from datetime import UTC, datetime, timedelta

import jwt
import pytest

from app.core.security import (
    PBKDF2_ITERATIONS,
    JWTService,
    TokenError,
    check_password,
    make_password,
    verify_password,
)
from tests.fixtures import django_ref as ref

JWT = JWTService(
    signing_key=ref.CLAVE_FICTICIA,
    algorithm="HS256",
    access_lifetime=timedelta(hours=1),
    refresh_lifetime=timedelta(days=7),
)
AHORA = datetime(2026, 12, 8, 12, 0, 0, tzinfo=UTC)


# -- contraseñas ---------------------------------------------------------------


@pytest.mark.parametrize(
    ("encoded", "must_update"),
    [
        (ref.HASH_SHA256_1M, False),
        (ref.HASH_SHA256_1000, True),  # iteraciones distintas a las de Django 5.2
        (ref.HASH_SHA1_1000, True),  # algoritmo no preferido
        (ref.HASH_SALT_CORTA, True),  # salt con menos de 128 bits
    ],
)
def test_verifica_hashes_generados_por_django(encoded: str, must_update: bool) -> None:
    assert verify_password(ref.PASSWORD, encoded) == (True, must_update)
    assert verify_password("otra", encoded) == (False, must_update)


@pytest.mark.parametrize(
    "encoded",
    ["", "!unusable", "texto-plano", "argon2$argon2id$v=19$m=1,t=1,p=1$x$y", "pbkdf2_sha256$x$s$h"],
)
def test_formatos_no_verificables(encoded: str) -> None:
    assert verify_password(ref.PASSWORD, encoded) == (False, False)


def test_make_password_formato_django() -> None:
    encoded = make_password("nueva")
    algoritmo, iteraciones, salt, _ = encoded.split("$")
    assert (algoritmo, int(iteraciones), len(salt)) == ("pbkdf2_sha256", PBKDF2_ITERATIONS, 22)
    assert check_password("nueva", encoded)
    assert verify_password("nueva", encoded) == (True, False)


# -- JWT -----------------------------------------------------------------------


def test_tokens_de_django_son_validos() -> None:
    refresh = JWT.decode(ref.DJANGO_REFRESH)
    access = JWT.decode(ref.DJANGO_ACCESS)
    assert refresh == ref.DJANGO_REFRESH_PAYLOAD
    assert access == ref.DJANGO_ACCESS_PAYLOAD
    JWT.verify(refresh, "refresh", AHORA)
    JWT.verify(access, "access", AHORA)


def test_par_de_tokens_igual_que_simplejwt() -> None:
    refresh = JWT.refresh_for_user(42, AHORA)
    access = JWT.access_from_refresh(refresh, AHORA)
    epoch = int(AHORA.timestamp())
    assert list(refresh) == ["token_type", "exp", "iat", "jti", "user_id"]
    assert list(access) == ["token_type", "exp", "iat", "jti", "user_id"]
    assert refresh["exp"] - epoch == 7 * 24 * 3600
    assert access["exp"] - epoch == 3600
    assert refresh["iat"] == access["iat"] == epoch
    assert refresh["jti"] != access["jti"]
    assert jwt.get_unverified_header(JWT.encode(access)) == {"alg": "HS256", "typ": "JWT"}


def test_refresh_desde_token_de_django_copia_iat_y_rota() -> None:
    refresh = JWT.decode(ref.DJANGO_REFRESH)
    access = JWT.access_from_refresh(refresh, AHORA)
    rotado = JWT.rotate_refresh(refresh, AHORA)
    assert access["iat"] == ref.DJANGO_REFRESH_PAYLOAD["iat"]  # se copia, como SimpleJWT
    assert access["exp"] == int(AHORA.timestamp()) + 3600
    assert list(rotado) == list(refresh)
    assert rotado["jti"] != refresh["jti"]
    assert rotado["iat"] == int(AHORA.timestamp())


@pytest.mark.parametrize(
    ("payload", "tipo", "mensaje"),
    [
        ({"token_type": "access", "iat": 1, "jti": "x"}, "access", "Token has no '{}' claim"),
        ({"token_type": "access", "exp": 4004230829, "iat": 1}, "access", "Token has no id"),
        ({"exp": 4004230829, "iat": 1, "jti": "x"}, "access", "Token has no type"),
        (
            {"token_type": "refresh", "exp": 4004230829, "jti": "x"},
            "access",
            "Token has wrong type",
        ),
    ],
)
def test_errores_de_verificacion(payload: dict[str, object], tipo: str, mensaje: str) -> None:
    decodificado = JWT.decode(jwt.encode(payload, ref.CLAVE_FICTICIA, algorithm="HS256"))
    with pytest.raises(TokenError) as exc:
        JWT.verify(decodificado, tipo, AHORA)  # type: ignore[arg-type]
    assert exc.value.mensaje.key == mensaje


@pytest.mark.parametrize(
    "token",
    [
        "basura",
        jwt.encode({"exp": 1}, ref.CLAVE_FICTICIA, algorithm="HS256"),  # expirado
        jwt.encode({"exp": 4004230829}, "otra-clave-de-32-bytes-o-mas-123456", algorithm="HS256"),
    ],
)
def test_tokens_invalidos(token: str) -> None:
    with pytest.raises(TokenError) as exc:
        JWT.decode(token)
    assert exc.value.mensaje.key == "Token is invalid or expired"


def test_algoritmo_no_permitido() -> None:
    token = jwt.encode({"exp": 4004230829}, ref.CLAVE_FICTICIA * 2, algorithm="HS512")
    with pytest.raises(TokenError) as exc:
        JWT.decode(token)
    assert exc.value.mensaje.key == "Invalid algorithm specified"
