import pytest
from pydantic import ValidationError

from app.core.config import Settings

BASE = {
    "DATABASE_URL": "postgresql+asyncpg://u:p@localhost:5432/sinvcar",
    "REDIS_URL": "redis://localhost:6379/0",
    "JWT_SIGNING_KEY": "clave-ficticia",
}


@pytest.fixture(autouse=True)
def _sin_entorno(monkeypatch: pytest.MonkeyPatch) -> None:
    for nombre in (*BASE, "CORS_ORIGINS", "NODE_ROLE", "JWT_ALGORITHM"):
        monkeypatch.delenv(nombre, raising=False)


def _settings(**extra: str) -> Settings:
    return Settings(_env_file=None, **{**BASE, **extra})  # type: ignore[arg-type]


def test_valores_por_defecto_igual_que_simplejwt() -> None:
    s = _settings()
    assert s.JWT_ALGORITHM == "HS256"
    assert s.ACCESS_TOKEN_MINUTES == 60
    assert s.REFRESH_TOKEN_DAYS == 7
    assert s.NODE_ROLE == "central"
    assert s.CORS_ORIGINS == []


def test_cors_separado_por_comas(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:5173, tauri://localhost,")
    for k, v in BASE.items():
        monkeypatch.setenv(k, v)
    s = Settings(_env_file=None)
    assert s.CORS_ORIGINS == ["http://localhost:5173", "tauri://localhost"]


def test_database_url_requiere_asyncpg() -> None:
    with pytest.raises(ValidationError, match="asyncpg"):
        _settings(DATABASE_URL="postgresql://u:p@localhost:5432/sinvcar")


def test_node_role_invalido() -> None:
    with pytest.raises(ValidationError):
        _settings(NODE_ROLE="sucursal")
