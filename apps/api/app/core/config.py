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

    # Rol del nodo en la topología distribuida (1 central + tiendas).
    NODE_ROLE: Literal["central", "tienda"] = "central"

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
