"""Tests de contrato Django vs FastAPI (paso 1.4)."""

from __future__ import annotations

import os
import socket
import subprocess
import time
from collections.abc import AsyncIterator
from pathlib import Path
from urllib.parse import urlsplit

import httpx
import pytest
from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from app.core.config import Settings
from tests.fixtures import django_ref as ref

pytestmark = [pytest.mark.integration, pytest.mark.contract]

DJANGO_BACKEND = Path("/home/jesus/Repos/portafolio/sinvcar-main/backend")
DJANGO_PYTHON = "/tmp/drfcheck-venv/bin/python"
SEED = Path(__file__).resolve().parent.parent / "fixtures" / "datos_contrato.sql"


def _libre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        puerto: int = s.getsockname()[1]
        return puerto


def _normalizar(valor: object) -> object:
    if isinstance(valor, dict):
        return {k: _normalizar(v) for k, v in valor.items()}
    if isinstance(valor, list):
        return [_normalizar(v) for v in valor]
    if isinstance(valor, str) and valor.startswith("http"):
        p = urlsplit(valor)
        return {"url_path": p.path, "url_query": sorted(p.query.split("&")) if p.query else []}
    return valor


@pytest.fixture(scope="module")
async def django_url(legacy_schema: str, settings: Settings) -> AsyncIterator[str]:
    if not Path(DJANGO_PYTHON).exists() or not DJANGO_BACKEND.exists():
        pytest.skip("Entorno Django de referencia no disponible en local")
    eng = create_async_engine(str(settings.DATABASE_URL))
    async with eng.begin() as conn:
        for stmt in SEED.read_text().split(";"):
            if stmt.strip():
                await conn.exec_driver_sql(stmt)
    await eng.dispose()
    parts = urlsplit(str(settings.DATABASE_URL))
    port = _libre()
    env = {
        **os.environ,
        "SECRET_KEY": settings.JWT_SIGNING_KEY.get_secret_value(),
        "DEBUG": "False",
        "ALLOWED_HOSTS": "127.0.0.1,localhost",
        "DB_NAME": parts.path.lstrip("/"),
        "DB_USER": parts.username or "",
        "DB_PASSWORD": parts.password or "",
        "DB_HOST": parts.hostname or "",
        "DB_PORT": str(parts.port),
        "PYTHONUNBUFFERED": "1",
    }
    proc = subprocess.Popen(
        [DJANGO_PYTHON, "manage.py", "runserver", f"127.0.0.1:{port}", "--noreload"],
        cwd=DJANGO_BACKEND,
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        url = f"http://127.0.0.1:{port}"
        for _ in range(100):
            if proc.poll() is not None:
                pytest.skip(f"Django de referencia no pudo iniciar: {proc.returncode}")
            try:
                httpx.get(f"{url}/api/auth/token/", timeout=1)
                break
            except Exception:
                time.sleep(0.2)
        else:
            pytest.skip("Django de referencia no arrancó")
        yield url
    finally:
        proc.terminate()
        proc.wait(timeout=10)


async def _token(client: AsyncClient, settings: Settings) -> str:
    eng = create_async_engine(str(settings.DATABASE_URL))
    async with eng.begin() as conn:
        await conn.execute(text("UPDATE auth_user SET last_login=NULL WHERE username='contrato'"))
    await eng.dispose()
    resp = await client.post(
        "/api/v2/auth/token",
        json={"username": "contrato", "password": ref.PASSWORD},
    )
    assert resp.status_code == 200, resp.text
    return str(resp.json()["access"])


CASES: list[tuple[str, str]] = [
    ("inventario/marcas/", "inventario/marcas"),
    ("inventario/marcas/M1/", "inventario/marcas/M1"),
    ("inventario/marcas/?ordering=-cmaclave", "inventario/marcas?ordering=-cmaclave"),
    ("inventario/marcas/?search=Marca+Dos", "inventario/marcas?search=Marca+Dos"),
    ("inventario/unidades-medida/", "inventario/unidades-medida"),
    ("inventario/unidades-medida/PZ/", "inventario/unidades-medida/PZ"),
    ("inventario/hacienda/", "inventario/hacienda"),
    ("inventario/hacienda/H1/", "inventario/hacienda/H1"),
    ("inventario/articulos/", "inventario/articulos"),
    ("inventario/articulos/A1/", "inventario/articulos/A1"),
    ("inventario/articulos/A1/almacenes/", "inventario/articulos/A1/almacenes"),
    (
        "inventario/articulos/costo_por_almacen/?almacen=A",
        "inventario/articulos/costo_por_almacen?almacen=A",
    ),
    ("inventario/articulos-almacen/", "inventario/articulos-almacen"),
    (
        "inventario/articulos-almacen/inventario-producto/?almacen=A&articulo=A1",
        "inventario/articulos-almacen/inventario-producto?almacen=A&articulo=A1",
    ),
    (
        "inventario/articulos-almacen/inventario-por-almacen/?almacen=A",
        "inventario/articulos-almacen/inventario-por-almacen?almacen=A",
    ),
    (
        "inventario/articulos-almacen/catalogo-por-almacen/?almacen=A",
        "inventario/articulos-almacen/catalogo-por-almacen?almacen=A",
    ),
    ("inventario/parametros/", "inventario/parametros"),
    ("inventario/parametros/1/", "inventario/parametros/1"),
    ("inventario/escalas-precios/", "inventario/escalas-precios"),
    ("inventario/escalas-precios/A/", "inventario/escalas-precios/A"),
    ("inventario/escalas-precios/resumen/", "inventario/escalas-precios/resumen"),
    ("inventario/escalas-precios/total/", "inventario/escalas-precios/total"),
    ("inventario/fisico/", "inventario/fisico"),
    ("inventario/fisico/IF00001/", "inventario/fisico/IF00001"),
    ("inventario/fisico-detalle/", "inventario/fisico-detalle"),
    ("clientes/", "catalogos/clientes"),
    ("clientes/CLI010101AB1/", "catalogos/clientes/CLI010101AB1"),
    ("clientes/buscar_rfc/?rfc=CLI010101AB1", "catalogos/clientes/buscar_rfc?rfc=CLI010101AB1"),
    ("conceptos-gastos/", "catalogos/conceptos-gastos"),
    (
        "conceptos-gastos/buscar_clave/?clave=C01",
        "catalogos/conceptos-gastos/buscar_clave?clave=C01",
    ),
    ("empleados/", "catalogos/empleados"),
    ("empleados/E000001/", "catalogos/empleados/E000001"),
    (
        "empleados/buscar_consecutivo/?consecutivo=E000001",
        "catalogos/empleados/buscar_consecutivo?consecutivo=E000001",
    ),
    ("hacienda-catalogos/", "catalogos/hacienda-catalogos"),
    ("hacienda-catalogos/H1/", "catalogos/hacienda-catalogos/H1"),
    (
        "hacienda-catalogos/buscar_clave/?clave=H1",
        "catalogos/hacienda-catalogos/buscar_clave?clave=H1",
    ),
    ("procesos/", "catalogos/procesos"),
    ("procesos/P1/", "catalogos/procesos/P1"),
    ("procesos/buscar_clave/?clave=P1", "catalogos/procesos/buscar_clave?clave=P1"),
    ("gastos-catalogo/", "catalogos/gastos-catalogo"),
    ("gastos-catalogo/G00001/", "catalogos/gastos-catalogo/G00001"),
    (
        "gastos-catalogo/buscar_consecutivo/?consecutivo=G00001",
        "catalogos/gastos-catalogo/buscar_consecutivo?consecutivo=G00001",
    ),
    ("almacenes-traspaso/", "catalogos/almacenes-traspaso"),
    ("usos-factura/", "catalogos/usos-factura"),
    ("usos-factura/U01/", "catalogos/usos-factura/U01"),
    ("formas-pago-factura/", "catalogos/formas-pago-factura"),
    ("formas-pago-factura/FP/", "catalogos/formas-pago-factura/FP"),
    ("proveedores/", "proveedores/"),
    ("proveedores/PR1/", "proveedores/PR1"),
    ("proveedores/buscar_rfc/?rfc=RFP010101AB1", "proveedores/buscar_rfc?rfc=RFP010101AB1"),
    ("proveedores/?search=Uno&ordering=-cprclave", "proveedores/?search=Uno&ordering=-cprclave"),
    ("niveles-usuario/", "niveles-usuario/"),
    ("niveles-usuario/05/", "niveles-usuario/05"),
    ("niveles-usuario/?search=ADMIN", "niveles-usuario/?search=ADMIN"),
    ("usuarios/", "usuarios/"),
    ("usuarios/?search=otro", "usuarios/?search=otro"),
    ("usuarios/000001/", "usuarios/000001"),
    ("usuarios/me/", "usuarios/me"),
    ("usuarios/activos/", "usuarios/activos"),
    ("tareas/", "tareas/"),
    ("tareas/?search=Uno", "tareas/?search=Uno"),
    ("tareas/001/", "tareas/001"),
    ("tareas-permisos/", "tareas-permisos/"),
    ("tareas-permisos/1/", "tareas-permisos/1"),
    ("tareas-permisos/?codusu=000001", "tareas-permisos/?codusu=000001"),
    ("tareas-permisos/?codtare=001", "tareas-permisos/?codtare=001"),
    ("tareas-permisos/plantilla/05/", "tareas-permisos/plantilla/05"),
    ("tareas-permisos/niveles-por-tarea/001/", "tareas-permisos/niveles-por-tarea/001"),
    ("tareas-permisos/usuarios-por-tarea/001/", "tareas-permisos/usuarios-por-tarea/001"),
    ("perfiles-usuario/", "perfiles-usuario/"),
    ("perfiles-usuario/1/", "perfiles-usuario/1"),
    ("estadisticas/", "estadisticas"),
    ("estadisticas/EV000001/", "estadisticas/EV000001"),
    ("estadisticas/detalles/", "estadisticas/detalles"),
    (
        "estadisticas/detalles/EV000001,Descripcion%20Uno,A1/",
        "estadisticas/detalles/EV000001,Descripcion%20Uno,A1",
    ),
    ("inventario/articulos/?carmarca=M1", "inventario/articulos?carmarca=M1"),
    ("inventario/articulos/?search=750001", "inventario/articulos?search=750001"),
    ("inventario/articulos/?ordering=cardescri", "inventario/articulos?ordering=cardescri"),
    (
        "inventario/articulos-almacen/?aaalmacen=A&aaarticul=A1",
        "inventario/articulos-almacen?aaalmacen=A&aaarticul=A1",
    ),
    (
        "inventario/articulos-almacen/inventario-producto/?clave=A1",
        "inventario/articulos-almacen/inventario-producto?clave=A1",
    ),
    (
        "inventario/articulos-almacen/inventario-producto/?clave=ZZ",
        "inventario/articulos-almacen/inventario-producto?clave=ZZ",
    ),
    ("inventario/escalas-precios/?pealmacen=A", "inventario/escalas-precios?pealmacen=A"),
    ("inventario/fisico/?inestado=false&ina=true", "inventario/fisico?inestado=false&ina=true"),
    ("inventario/fisico/?search=RESP%20DOS", "inventario/fisico?search=RESP%20DOS"),
    ("inventario/fisico/?ordering=inconsecu", "inventario/fisico?ordering=inconsecu"),
    (
        "inventario/fisico-detalle/?inconsinv=IF00001&inarticul=A1",
        "inventario/fisico-detalle?inconsinv=IF00001&inarticul=A1",
    ),
    ("inventario/fisico-detalle/?search=Detalle", "inventario/fisico-detalle?search=Detalle"),
    (
        "inventario/fisico-detalle/?ordering=infechhor",
        "inventario/fisico-detalle?ordering=infechhor",
    ),
    (
        "clientes/?search=Cliente&ordering=-cclnombre",
        "catalogos/clientes?search=Cliente&ordering=-cclnombre",
    ),
    ("conceptos-gastos/?ordering=-ccoclave", "catalogos/conceptos-gastos?ordering=-ccoclave"),
    (
        "empleados/?search=Empleado&ordering=-emconsecu",
        "catalogos/empleados?search=Empleado&ordering=-emconsecu",
    ),
    (
        "hacienda-catalogos/?search=Hacienda&ordering=-chaclave",
        "catalogos/hacienda-catalogos?search=Hacienda&ordering=-chaclave",
    ),
    (
        "procesos/?ordering=-cprclave&search=Proceso",
        "catalogos/procesos?ordering=-cprclave&search=Proceso",
    ),
    (
        "gastos-catalogo/?ordering=gadescrip&search=Gasto",
        "catalogos/gastos-catalogo?ordering=gadescrip&search=Gasto",
    ),
    (
        "almacenes-traspaso/?search=Traspaso&ordering=-catclave",
        "catalogos/almacenes-traspaso?search=Traspaso&ordering=-catclave",
    ),
    (
        "usos-factura/?ordering=-cusclave&search=Uso",
        "catalogos/usos-factura?ordering=-cusclave&search=Uso",
    ),
    (
        "formas-pago-factura/?search=Efectivo&ordering=cfpdescri",
        "catalogos/formas-pago-factura?search=Efectivo&ordering=cfpdescri",
    ),
    ("proveedores/?ordering=-cprclave", "proveedores/?ordering=-cprclave"),
    ("proveedores/?ordering=cprclave", "proveedores/?ordering=cprclave"),
    ("proveedores/?search=Proveedor%20Dos", "proveedores/?search=Proveedor%20Dos"),
    ("usuarios/?cunivusu=05", "usuarios/?cunivusu=05"),
    ("usuarios/?cusactivo=false", "usuarios/?cusactivo=false"),
    ("usuarios/?search=Otro", "usuarios/?search=Otro"),
    ("tareas-permisos/?tpconsusu=000001", "tareas-permisos/?tpconsusu=000001"),
    ("tareas-permisos/?codusu=000001&codtare=001", "tareas-permisos/?codusu=000001&codtare=001"),
    ("estadisticas/?evestado=true", "estadisticas?evestado=true"),
    ("estadisticas/?evtipoest=MENSUAL", "estadisticas?evtipoest=MENSUAL"),
    ("estadisticas/?search=EV000002", "estadisticas?search=EV000002"),
    ("estadisticas/?ordering=evconsecu", "estadisticas?ordering=evconsecu"),
    ("estadisticas/detalles/?eaconsest=EV000001", "estadisticas/detalles?eaconsest=EV000001"),
    ("estadisticas/detalles/?ordering=-eaarticul", "estadisticas/detalles?ordering=-eaarticul"),
    ("inventario/marcas/NO/", "inventario/marcas/NO"),
    ("inventario/unidades-medida/NO/", "inventario/unidades-medida/NO"),
    ("inventario/hacienda/NO/", "inventario/hacienda/NO"),
    ("inventario/articulos/NO/", "inventario/articulos/NO"),
    ("inventario/articulos-almacen/999999/", "inventario/articulos-almacen/999999"),
    ("inventario/parametros/999999/", "inventario/parametros/999999"),
    ("inventario/escalas-precios/ZZ/", "inventario/escalas-precios/ZZ"),
    ("inventario/fisico/NO/", "inventario/fisico/NO"),
    ("inventario/fisico-detalle/NO/", "inventario/fisico-detalle/NO"),
    ("clientes/NO/", "catalogos/clientes/NO"),
    ("clientes/buscar_rfc/?rfc=NO", "catalogos/clientes/buscar_rfc?rfc=NO"),
    ("conceptos-gastos/NO/", "catalogos/conceptos-gastos/NO"),
    ("conceptos-gastos/buscar_clave/?clave=NO", "catalogos/conceptos-gastos/buscar_clave?clave=NO"),
    ("empleados/NO/", "catalogos/empleados/NO"),
    (
        "empleados/buscar_consecutivo/?consecutivo=NO",
        "catalogos/empleados/buscar_consecutivo?consecutivo=NO",
    ),
    ("hacienda-catalogos/NO/", "catalogos/hacienda-catalogos/NO"),
    (
        "hacienda-catalogos/buscar_clave/?clave=NO",
        "catalogos/hacienda-catalogos/buscar_clave?clave=NO",
    ),
    ("procesos/NO/", "catalogos/procesos/NO"),
    ("procesos/buscar_clave/?clave=NO", "catalogos/procesos/buscar_clave?clave=NO"),
    ("gastos-catalogo/NO/", "catalogos/gastos-catalogo/NO"),
    (
        "gastos-catalogo/buscar_consecutivo/?consecutivo=NO",
        "catalogos/gastos-catalogo/buscar_consecutivo?consecutivo=NO",
    ),
    ("almacenes-traspaso/NO/", "catalogos/almacenes-traspaso/NO"),
    ("usos-factura/NO/", "catalogos/usos-factura/NO"),
    ("formas-pago-factura/NO/", "catalogos/formas-pago-factura/NO"),
    ("proveedores/NO/", "proveedores/NO"),
    ("proveedores/buscar_rfc/?rfc=NO", "proveedores/buscar_rfc?rfc=NO"),
    ("niveles-usuario/99/", "niveles-usuario/99"),
    ("usuarios/NO/", "usuarios/NO"),
    ("tareas/NO/", "tareas/NO"),
    ("tareas-permisos/999/", "tareas-permisos/999"),
    ("perfiles-usuario/999/", "perfiles-usuario/999"),
    ("estadisticas/NO/", "estadisticas/NO"),
    ("estadisticas/detalles/NO,NO,NO/", "estadisticas/detalles/NO,NO,NO"),
    ("inventario/marcas/?ordering=bad", "inventario/marcas?ordering=bad"),
    ("inventario/marcas/?search=NoExiste", "inventario/marcas?search=NoExiste"),
    ("tareas-permisos/plantilla/99/", "tareas-permisos/plantilla/99"),
    ("tareas-permisos/niveles-por-tarea/NO/", "tareas-permisos/niveles-por-tarea/NO"),
    ("tareas-permisos/usuarios-por-tarea/NO/", "tareas-permisos/usuarios-por-tarea/NO"),
    ("inventario/marcas/?page=2", "inventario/marcas?page=2"),
    ("inventario/marcas/?page_size=1&page=2", "inventario/marcas?page_size=1&page=2"),
    ("inventario/marcas/?page=abc", "inventario/marcas?page=abc"),
    ("clientes/buscar_rfc/", "catalogos/clientes/buscar_rfc"),
    ("conceptos-gastos/buscar_clave/", "catalogos/conceptos-gastos/buscar_clave"),
    ("empleados/buscar_consecutivo/", "catalogos/empleados/buscar_consecutivo"),
    ("hacienda-catalogos/buscar_clave/", "catalogos/hacienda-catalogos/buscar_clave"),
    ("procesos/buscar_clave/", "catalogos/procesos/buscar_clave"),
    ("gastos-catalogo/buscar_consecutivo/", "catalogos/gastos-catalogo/buscar_consecutivo"),
    ("proveedores/buscar_rfc/", "proveedores/buscar_rfc"),
    ("inventario/articulos/buscar_codigo/", "inventario/articulos/buscar_codigo"),
    ("inventario/marcas/?page_size=0", "inventario/marcas?page_size=0"),
    ("inventario/articulos-almacen/1/", "inventario/articulos-almacen/1"),
    (
        "inventario/articulos-almacen/inventario-producto/",
        "inventario/articulos-almacen/inventario-producto",
    ),
    (
        "inventario/articulos-almacen/inventario-por-almacen/",
        "inventario/articulos-almacen/inventario-por-almacen",
    ),
    (
        "inventario/articulos-almacen/catalogo-por-almacen/",
        "inventario/articulos-almacen/catalogo-por-almacen",
    ),
    ("inventario/articulos/NO/almacenes/", "inventario/articulos/NO/almacenes"),
    ("inventario/articulos/costo_por_almacen/", "inventario/articulos/costo_por_almacen"),
    (
        "inventario/articulos/costo_por_almacen/?articul=NO",
        "inventario/articulos/costo_por_almacen?articul=NO",
    ),
    (
        "inventario/articulos/costo_por_almacen/?articul=A1&almacen=B",
        "inventario/articulos/costo_por_almacen?articul=A1&almacen=B",
    ),
    ("inventario/escalas-precios/comparar-mastloc/", "inventario/escalas-precios/comparar-mastloc"),
    (
        "inventario/escalas-precios/comparar-mastloc/?origen=A&destino=B",
        "inventario/escalas-precios/comparar-mastloc?origen=A&destino=B",
    ),
    (
        "inventario/escalas-precios/comparar-mastloc/?origen=NO&destino=B",
        "inventario/escalas-precios/comparar-mastloc?origen=NO&destino=B",
    ),
    (
        "inventario/escalas-precios/comparar-mastloc/?origen=A&destino=NO",
        "inventario/escalas-precios/comparar-mastloc?origen=A&destino=NO",
    ),
    (
        "inventario/fisico/?inb=true&inc=false&ind=false&inconfigu=true",
        "inventario/fisico?inb=true&inc=false&ind=false&inconfigu=true",
    ),
    (
        "inventario/fisico-detalle/?inestado=false&inresulta=A&inarticul=A1",
        "inventario/fisico-detalle?inestado=false&inresulta=A&inarticul=A1",
    ),
    (
        "inventario/fisico-detalle/?inestado=true&inresulta=B",
        "inventario/fisico-detalle?inestado=true&inresulta=B",
    ),
    ("almacenes-traspaso/T/", "catalogos/almacenes-traspaso/T"),
    ("almacenes-traspaso/NO/", "catalogos/almacenes-traspaso/NO"),
    (
        "estadisticas/detalles/?eaarticul=A1&eadescri=Descripcion%20Uno",
        "estadisticas/detalles?eaarticul=A1&eadescri=Descripcion%20Uno",
    ),
    ("usuarios/?search=Usuario%20Contrato", "usuarios/?search=Usuario%20Contrato"),
    ("tareas/?search=Tarea%20Uno", "tareas/?search=Tarea%20Uno"),
    ("inventario/marcas/?page=2", "inventario/marcas?page=2"),
    ("inventario/unidades-medida/?page=2", "inventario/unidades-medida?page=2"),
    ("inventario/parametros/?page=2", "inventario/parametros?page=2"),
    ("inventario/marcas/?page_size=0", "inventario/marcas?page_size=0"),
    ("inventario/unidades-medida/?page_size=0", "inventario/unidades-medida?page_size=0"),
    ("inventario/unidades-medida/?page=abc", "inventario/unidades-medida?page=abc"),
    ("tareas-permisos/mis_tareas/", "usuarios/mis-tareas"),
    ("tareas-permisos/?tpconstar=001", "tareas-permisos/?tpconstar=001"),
    ("tareas-permisos/?tpconsniv=05", "tareas-permisos/?tpconsniv=05"),
]


DIVERGENCIAS_CONOCIDAS = [
    (
        'inventario/fisico-detalle/["IF00001","2025-03-01T10:15:00Z","A1"]/',
        'inventario/fisico-detalle/["IF00001","2025-03-01T10:15:00Z","A1"]',
        "Django devuelve 404 por CompositePrimaryKey; FastAPI implementa el retrieve correcto",
    ),
    (
        "inventario/unidades-medida/?page_size=1&page=2",
        "inventario/unidades-medida?page_size=1&page=2",
        "Django ignora page_size y devuelve 404; FastAPI soporta page_size según el brief",
    ),
    (
        "inventario/articulos/?page_size=1&page=2",
        "inventario/articulos?page_size=1&page=2",
        "Django ignora page_size y devuelve 404; FastAPI soporta page_size según el brief",
    ),
    (
        "inventario/articulos/bajo_stock/",
        "inventario/articulos/bajo_stock",
        "Django devuelve 500 por campos inexistentes; FastAPI implementa la intención",
    ),
    (
        "inventario/articulos/inactivos/",
        "inventario/articulos/inactivos",
        "Django devuelve 500 por campos inexistentes; FastAPI implementa la intención",
    ),
    (
        "inventario/articulos/buscar_codigo/?codigo=750001",
        "inventario/articulos/buscar_codigo?codigo=750001",
        "Django devuelve 500 por campos inexistentes; FastAPI implementa la intención",
    ),
]


@pytest.mark.parametrize(("dj_path", "fa_path"), CASES, ids=[c[1] for c in CASES])
async def test_respuesta_coincide_con_django(
    client: AsyncClient,
    settings: Settings,
    django_url: str,
    dj_path: str,
    fa_path: str,
) -> None:
    token = await _token_cached(client, settings, django_url)
    headers = {"Authorization": f"Bearer {token}", "Accept-Language": "es-MX"}
    async with httpx.AsyncClient(base_url=django_url, headers=headers) as dj:
        rd = await dj.get(f"/api/{dj_path}")
        rf = await client.get(f"/api/v2/{fa_path}", headers=headers)
    assert rd.status_code == rf.status_code, f"Django: {rd.text}\nFastAPI: {rf.text}"
    dj_body = _normalizar(rd.json() if rd.content else None)
    fa_body = _normalizar(rf.json() if rf.content else None)
    assert fa_body == dj_body


_TOKEN_CACHE: dict[str, str] = {}


async def _token_cached(client: AsyncClient, settings: Settings, django_url: str) -> str:
    if "token" not in _TOKEN_CACHE:
        _TOKEN_CACHE["token"] = await _token(client, settings)
    return _TOKEN_CACHE["token"]


@pytest.fixture(autouse=True)
def _limpiar_token() -> None:
    _TOKEN_CACHE.clear()


@pytest.mark.xfail(strict=True, reason="divergencia deliberada o bug de Django documentado")
@pytest.mark.parametrize(
    ("dj_path", "fa_path", "motivo"),
    DIVERGENCIAS_CONOCIDAS,
    ids=[c[0] for c in DIVERGENCIAS_CONOCIDAS],
)
async def test_divergencias_conocidas(
    client: AsyncClient,
    settings: Settings,
    django_url: str,
    dj_path: str,
    fa_path: str,
    motivo: str,
) -> None:
    token = await _token_cached(client, settings, django_url)
    headers = {"Authorization": f"Bearer {token}", "Accept-Language": "es-MX"}
    async with httpx.AsyncClient(base_url=django_url, headers=headers) as dj:
        rd = await dj.get(f"/api/{dj_path}")
        rf = await client.get(f"/api/v2/{fa_path}", headers=headers)
    assert rd.status_code == rf.status_code, motivo
    assert _normalizar(rd.json()) == _normalizar(rf.json()), motivo
