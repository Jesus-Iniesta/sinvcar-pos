"""Seguridad compatible con Django 5.2 y SimpleJWT 5.4.0, sin depender de Django.

Contraseñas
    Formato `algoritmo$iteraciones$salt$hash` (base64) de los hashers PBKDF2 de
    Django. Se reproducen `verify_password` (con `must_update`) y
    `make_password` para `pbkdf2_sha256` (el preferido, 1 000 000 iteraciones en
    Django 5.2) y `pbkdf2_sha1`. Cualquier otro formato (argon2, bcrypt, scrypt,
    md5…) se trata como no verificable, igual que Django cuando el hasher no
    está instalado.

JWT
    Mismos claims, orden y reglas que SimpleJWT: `token_type`, `exp`, `iat`,
    `jti`, `user_id`; HS256 firmado con el SECRET_KEY de Django. Un token emitido
    por cualquiera de los dos backends es válido en el otro.
"""

import base64
import hashlib
import hmac
import math
import secrets
import string
from calendar import timegm
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any, Literal
from uuid import uuid4

import jwt

from app.core.config import Settings
from app.core.i18n import Msg

# ---------------------------------------------------------------------------
# Contraseñas (django.contrib.auth.hashers)
# ---------------------------------------------------------------------------

PBKDF2_ITERATIONS = 1_000_000  # PBKDF2PasswordHasher.iterations en Django 5.2
PREFERRED_ALGORITHM = "pbkdf2_sha256"
UNUSABLE_PASSWORD_PREFIX = "!"
SALT_ENTROPY = 128
RANDOM_STRING_CHARS = string.ascii_letters + string.digits

_DIGESTS: dict[str, Callable[[], Any]] = {
    "pbkdf2_sha256": hashlib.sha256,
    "pbkdf2_sha1": hashlib.sha1,
}


def _pbkdf2_encode(algorithm: str, password: str, salt: str, iterations: int) -> str:
    digest = _DIGESTS[algorithm]
    raw = hashlib.pbkdf2_hmac(
        digest().name, password.encode(), salt.encode(), iterations, digest().digest_size
    )
    hash_b64 = base64.b64encode(raw).decode("ascii").strip()
    return f"{algorithm}${iterations}${salt}${hash_b64}"


def _must_update_salt(salt: str) -> bool:
    return len(salt) * math.log2(len(RANDOM_STRING_CHARS)) < SALT_ENTROPY


def _random_salt() -> str:
    size = math.ceil(SALT_ENTROPY / math.log2(len(RANDOM_STRING_CHARS)))
    return "".join(secrets.choice(RANDOM_STRING_CHARS) for _ in range(size))


def make_password(password: str) -> str:
    """Equivalente a `django.contrib.auth.hashers.make_password(password)`."""
    return _pbkdf2_encode(PREFERRED_ALGORITHM, password, _random_salt(), PBKDF2_ITERATIONS)


def verify_password(password: str | None, encoded: str | None) -> tuple[bool, bool]:
    """Equivalente a `django.contrib.auth.hashers.verify_password`.

    Devuelve `(es_correcta, debe_actualizarse)`. Es CPU intensiva (1M
    iteraciones): desde código async llámala en un hilo.
    """
    if password is None or encoded is None or encoded.startswith(UNUSABLE_PASSWORD_PREFIX):
        make_password(secrets.token_urlsafe(30))  # mismo tiempo que Django
        return False, False
    algorithm = encoded.split("$", 1)[0]
    partes = encoded.split("$", 3)
    if algorithm not in _DIGESTS or len(partes) != 4 or not partes[1].isdigit():
        make_password(secrets.token_urlsafe(30))
        return False, False
    _, iterations_txt, salt, _ = partes
    iterations = int(iterations_txt)
    must_update = (
        algorithm != PREFERRED_ALGORITHM
        or iterations != PBKDF2_ITERATIONS
        or _must_update_salt(salt)
    )
    calculado = _pbkdf2_encode(algorithm, password, salt, iterations)
    es_correcta = hmac.compare_digest(encoded.encode(), calculado.encode())
    return es_correcta, must_update


def check_password(password: str | None, encoded: str | None) -> bool:
    return verify_password(password, encoded)[0]


# ---------------------------------------------------------------------------
# JWT (rest_framework_simplejwt)
# ---------------------------------------------------------------------------

TokenType = Literal["access", "refresh"]
TOKEN_TYPE_CLAIM = "token_type"
USER_ID_CLAIM = "user_id"
JTI_CLAIM = "jti"
# Claims que RefreshToken no copia al access token que genera.
NO_COPY_CLAIMS = frozenset({TOKEN_TYPE_CLAIM, "exp", JTI_CLAIM})


class TokenError(Exception):
    """Token inválido; `mensaje` es el texto que SimpleJWT devolvería."""

    def __init__(self, mensaje: Msg) -> None:
        super().__init__(mensaje.key)
        self.mensaje = mensaje


def aware_utcnow() -> datetime:
    return datetime.now(UTC)


def datetime_to_epoch(dt: datetime) -> int:
    return timegm(dt.utctimetuple())


def datetime_from_epoch(ts: float) -> datetime:
    return datetime.fromtimestamp(ts, UTC)


@dataclass(frozen=True)
class JWTService:
    signing_key: str
    algorithm: str
    access_lifetime: timedelta
    refresh_lifetime: timedelta
    leeway: timedelta = timedelta(0)

    @classmethod
    def from_settings(cls, settings: Settings) -> "JWTService":
        return cls(
            signing_key=settings.JWT_SIGNING_KEY.get_secret_value(),
            algorithm=settings.JWT_ALGORITHM,
            access_lifetime=timedelta(minutes=settings.ACCESS_TOKEN_MINUTES),
            refresh_lifetime=timedelta(days=settings.REFRESH_TOKEN_DAYS),
        )

    def _lifetime(self, token_type: TokenType) -> timedelta:
        return self.access_lifetime if token_type == "access" else self.refresh_lifetime

    # -- construcción ------------------------------------------------------

    def new_payload(self, token_type: TokenType, now: datetime) -> dict[str, Any]:
        return {
            TOKEN_TYPE_CLAIM: token_type,
            "exp": datetime_to_epoch(now + self._lifetime(token_type)),
            "iat": datetime_to_epoch(now),
            JTI_CLAIM: uuid4().hex,
        }

    def refresh_for_user(self, user_id: int, now: datetime) -> dict[str, Any]:
        """`RefreshToken.for_user(user)`."""
        payload = self.new_payload("refresh", now)
        payload[USER_ID_CLAIM] = user_id
        return payload

    def access_from_refresh(
        self, refresh: dict[str, Any], refresh_time: datetime
    ) -> dict[str, Any]:
        """`RefreshToken.access_token`: copia los claims salvo tipo, exp y jti.

        `exp` se cuenta desde el instante en que se creó o decodificó el refresh
        (`refresh_time`) y `iat` queda el del refresh (se copia), como en SimpleJWT.
        """
        access = self.new_payload("access", refresh_time)
        for claim, value in refresh.items():
            if claim not in NO_COPY_CLAIMS:
                access[claim] = value
        return access

    def rotate_refresh(self, refresh: dict[str, Any], now: datetime) -> dict[str, Any]:
        """Rotación de TokenRefreshSerializer: nuevo jti, exp e iat (mismo orden de claims)."""
        rotado = dict(refresh)
        rotado[JTI_CLAIM] = uuid4().hex
        rotado["exp"] = datetime_to_epoch(now + self.refresh_lifetime)
        rotado["iat"] = datetime_to_epoch(now)
        return rotado

    def encode(self, payload: dict[str, Any]) -> str:
        return jwt.encode(payload, self.signing_key, algorithm=self.algorithm)

    # -- validación --------------------------------------------------------

    def decode(self, token: str | bytes) -> dict[str, Any]:
        """`TokenBackend.decode` de SimpleJWT."""
        try:
            payload: dict[str, Any] = jwt.decode(
                token,
                self.signing_key,
                algorithms=[self.algorithm],
                leeway=self.leeway,
                options={"verify_aud": False, "verify_signature": True},
            )
        except jwt.InvalidAlgorithmError as exc:
            raise TokenError(Msg("Invalid algorithm specified")) from exc
        except jwt.InvalidTokenError as exc:
            raise TokenError(Msg("Token is invalid or expired")) from exc
        return payload

    def check_exp(self, payload: dict[str, Any], now: datetime) -> None:
        if "exp" not in payload:
            raise TokenError(Msg("Token has no '{}' claim", ("exp",)))
        if datetime_from_epoch(payload["exp"]) <= now - self.leeway:
            raise TokenError(Msg("Token '{}' claim has expired", ("exp",)))

    def verify(
        self,
        payload: dict[str, Any],
        expected_type: TokenType | None,
        now: datetime,
    ) -> None:
        """`Token.verify()`: exp, jti y, si `expected_type`, el tipo (UntypedToken no)."""
        self.check_exp(payload, now)
        if JTI_CLAIM not in payload:
            raise TokenError(Msg("Token has no id"))
        if expected_type is not None:
            if TOKEN_TYPE_CLAIM not in payload:
                raise TokenError(Msg("Token has no type"))
            if payload[TOKEN_TYPE_CLAIM] != expected_type:
                raise TokenError(Msg("Token has wrong type"))
