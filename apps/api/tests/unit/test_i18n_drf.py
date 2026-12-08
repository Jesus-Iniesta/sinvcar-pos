import pytest

from app.core.errors import ApiError
from app.core.i18n import Msg, idioma_de_cabecera
from app.shared.drf import validar_char_fields


@pytest.mark.parametrize(
    ("cabecera", "idioma"),
    [
        (None, "es"),
        ("", "es"),
        ("es-MX,es;q=0.9", "es"),
        ("en-US,en;q=0.9", "en"),
        ("es;q=0.5, en;q=0.8", "en"),
        ("fr-FR", "es"),
        ("*", "es"),
    ],
)
def test_idioma(cabecera: str | None, idioma: str) -> None:
    assert idioma_de_cabecera(cabecera) == idioma


def test_mensajes_traducidos_como_django() -> None:
    m = Msg("Token has no '{}' claim", ("exp",))
    assert m.render("es") == "El token no tiene el privilegio 'exp'"
    assert m.render("en") == "Token has no 'exp' claim"
    assert Msg("No active account found for the given token.").render("es") == (
        "No active account found for the given token."
    )


def _errores(datos: dict[str, object]) -> dict[str, list[str]]:
    with pytest.raises(ApiError) as exc:
        validar_char_fields(datos, ["username", "password"])
    assert exc.value.status_code == 400
    return {k: [m.render("es") for m in v] for k, v in exc.value.body.items()}


def test_charfield_como_drf() -> None:
    assert validar_char_fields({"username": " ana ", "password": 12}, ["username", "password"]) == {
        "username": "ana",
        "password": "12",
    }
    assert _errores({}) == {
        "username": ["Este campo es requerido."],
        "password": ["Este campo es requerido."],
    }
    assert _errores({"username": "  ", "password": None}) == {
        "username": ["Este campo no puede estar en blanco."],
        "password": ["Este campo no puede ser nulo."],
    }
    assert _errores({"username": True, "password": []}) == {
        "username": ["Not a valid string."],
        "password": ["Not a valid string."],
    }
