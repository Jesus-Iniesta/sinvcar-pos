import pytest

from app.core.node import NodeRoleConfigError, role_from_master_rows


def test_central_si_master_nube_es_el_mismo_almacen() -> None:
    assert role_from_master_rows([("A", "A")]) == "CENTRAL"


def test_tienda_si_master_nube_es_otro_almacen() -> None:
    assert role_from_master_rows([("B", "A")]) == "TIENDA"


@pytest.mark.parametrize(
    ("rows", "mensaje"),
    [
        ([], "No hay almacén maestro"),
        ([("A", "A"), ("B", "A")], "varios almacenes maestros"),
        ([("A", None)], "no tiene pemastnub"),
        ([("A", "")], "no tiene pemastnub"),
    ],
)
def test_configuracion_invalida(rows: list[tuple[str, str | None]], mensaje: str) -> None:
    with pytest.raises(NodeRoleConfigError, match=mensaje):
        role_from_master_rows(rows)
