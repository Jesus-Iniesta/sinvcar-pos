"""Configuración de la aplicación leída de variables de entorno (o de `.env`).

Los valores por defecto replican la configuración actual de Django/SimpleJWT
(`backend/config/settings.py` de sinvcar-main) para que los tokens sean
compatibles entre ambos backends durante la migración.
"""

from functools import lru_cache
from typing import Annotated, Literal

from pydantic import Field, PostgresDsn, RedisDsn, SecretStr, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # Base de datos legada (la misma que usa Django). Driver obligatorio: asyncpg.
    DATABASE_URL: PostgresDsn

    REDIS_URL: RedisDsn

    # Debe ser el mismo valor que SECRET_KEY de Django: SimpleJWT firma con él.
    JWT_SIGNING_KEY: SecretStr
    # SimpleJWT usa HS256; se fija para no romper la compatibilidad de tokens.
    JWT_ALGORITHM: Literal["HS256"] = "HS256"
    ACCESS_TOKEN_MINUTES: int = Field(default=60, gt=0)  # SimpleJWT: timedelta(hours=1)
    REFRESH_TOKEN_DAYS: int = Field(default=7, gt=0)  # SimpleJWT: timedelta(days=7)
    # Revocar en Redis el refresh usado al rotar. Django hoy NO revoca (la app
    # token_blacklist no está instalada) y el frontend no guarda el refresh
    # rotado: activarlo antes de cambiar el frontend cerraría sesiones a las ~2 h.
    # Ver docs/adr/0003-refresh-tokens-y-blacklist.md.
    REFRESH_TOKEN_BLACKLIST: bool = False

    # Segundos que se cachean en Redis las tareas (esdtarpe) de cada usuario.
    TAREAS_CACHE_SECONDS: int = Field(default=300, ge=0)
    # Segundos que se cachean en Redis los catálogos de lectura (0 desactiva).
    CATALOGOS_CACHE_SECONDS: int = Field(default=60, ge=0)

    # Orígenes permitidos, separados por comas (mismo formato que
    # CORS_ALLOWED_ORIGINS en Django). NoDecode evita que se interprete como JSON.
    CORS_ORIGINS: Annotated[list[str], NoDecode] = Field(default_factory=list)

    @field_validator("DATABASE_URL")
    @classmethod
    def _requiere_asyncpg(cls, value: PostgresDsn) -> PostgresDsn:
        if value.scheme != "postgresql+asyncpg":
            raise ValueError("DATABASE_URL debe usar el esquema 'postgresql+asyncpg://'")
        return value

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def _separar_origenes(cls, value: object) -> object:
        if isinstance(value, str):
            return [origen.strip() for origen in value.split(",") if origen.strip()]
        return value


@lru_cache
def get_settings() -> Settings:
    """Devuelve la configuración (se lee una sola vez por proceso)."""
    return Settings()
