"""Repositorio SQLAlchemy de cuentas y consultas de usuarios sobre tablas legadas."""

from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.usuarios.adapters.db.models import (
    AuthUser,
    Escnivus,
    Esctarea,
    Escusuar,
    Esdtarpe,
    PerfilUsuario,
)
from app.modules.usuarios.application.dto import PerfilUsuarioSistema, PermisoTarea
from app.modules.usuarios.domain.entities import (
    CUSCLAVE_PLANTILLA,
    CuentaDjango,
    UsuarioSistema,
)


def _usuario(row: Escusuar) -> UsuarioSistema:
    return UsuarioSistema(
        cusclave=row.cusclave,
        cususuario=row.cususuario,
        cucontras=row.cucontras,
        cunivusu=row.cunivusu,
        cusnombre=row.cusnombre,
        cusapelli=row.cusapelli,
        cusemail=row.cusemail,
        cusalmace=row.cusalmace,
        custelef=row.custelef,
        cusactivo=row.cusactivo,
        cusfecult=row.cusfecult,
    )


def _cuenta(row: AuthUser) -> CuentaDjango:
    return CuentaDjango(
        id=row.id, username=row.username, password=row.password, is_active=row.is_active
    )


class SqlCuentasRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._s = session

    async def usuario_sistema_para_login(self, username: str) -> UsuarioSistema | None:
        # Django: escusuar.objects.filter(cususuario__iexact=username).first()
        stmt = (
            select(Escusuar)
            .where(func.upper(Escusuar.cususuario) == func.upper(username))
            .order_by(Escusuar.cusclave)
            .limit(1)
        )
        row = (await self._s.scalars(stmt)).first()
        return _usuario(row) if row else None

    async def usuario_sistema_por_username(self, username: str) -> UsuarioSistema | None:
        row = (
            await self._s.scalars(select(Escusuar).where(Escusuar.cususuario == username))
        ).first()
        return _usuario(row) if row else None

    async def actualizar_cucontras(self, cusclave: str, encoded: str) -> None:
        await self._s.execute(
            update(Escusuar).where(Escusuar.cusclave == cusclave).values(cucontras=encoded)
        )

    async def cuenta_por_username(self, username: str) -> CuentaDjango | None:
        row = (await self._s.scalars(select(AuthUser).where(AuthUser.username == username))).first()
        return _cuenta(row) if row else None

    async def cuenta_por_id(self, user_id: int) -> CuentaDjango | None:
        row = await self._s.get(AuthUser, user_id)
        return _cuenta(row) if row else None

    async def obtener_o_crear_cuenta(
        self, username: str, usuario: UsuarioSistema, password: str, ahora: datetime
    ) -> CuentaDjango:
        # User.objects.get_or_create(username=..., defaults={...}); el resto de
        # columnas con los valores por defecto del modelo User de Django.
        await self._s.execute(
            insert(AuthUser)
            .values(
                username=username,
                email=usuario.cusemail,
                first_name=usuario.cusnombre,
                last_name=usuario.cusapelli,
                is_active=usuario.cusactivo,
                password=password,
                last_login=None,
                is_superuser=False,
                is_staff=False,
                date_joined=ahora,
            )
            .on_conflict_do_nothing(index_elements=[AuthUser.username])
        )
        row = (
            await self._s.scalars(
                select(AuthUser)
                .where(AuthUser.username == username)
                .execution_options(populate_existing=True)
            )
        ).one()
        return _cuenta(row)

    async def sincronizar_cuenta(self, user_id: int, password: str, is_active: bool) -> None:
        await self._s.execute(
            update(AuthUser)
            .where(AuthUser.id == user_id)
            .values(password=password, is_active=is_active)
        )

    async def actualizar_password_cuenta(self, user_id: int, encoded: str) -> None:
        await self._s.execute(
            update(AuthUser).where(AuthUser.id == user_id).values(password=encoded)
        )

    async def asegurar_perfil(self, user_id: int, usuario: UsuarioSistema) -> None:
        # PerfilUsuario.objects.get_or_create(user=user, defaults={...}). Un
        # conflicto por cusclave (único) falla igual que en Django.
        await self._s.execute(
            insert(PerfilUsuario)
            .values(
                user=user_id,
                cusclave=usuario.cusclave,
                cunivusu=usuario.cunivusu,
                custelef=usuario.custelef,
                cusactivo=usuario.cusactivo,
                cusfecult=usuario.cusfecult,
            )
            .on_conflict_do_nothing(index_elements=[PerfilUsuario.user])
        )

    async def registrar_last_login(self, user_id: int, ahora: datetime) -> None:
        await self._s.execute(
            update(AuthUser).where(AuthUser.id == user_id).values(last_login=ahora)
        )


class SqlUsuariosQueries:
    def __init__(self, session: AsyncSession) -> None:
        self._s = session

    async def perfil_por_username(self, username: str) -> PerfilUsuarioSistema | None:
        # escusuar.objects.select_related('cunivusu').get(cususuario=username)
        stmt = (
            select(Escusuar, Escnivus.cnudescri)
            .outerjoin(Escnivus, Escnivus.cnuclave == Escusuar.cunivusu)
            .where(Escusuar.cususuario == username)
        )
        fila = (await self._s.execute(stmt)).first()
        if fila is None:
            return None
        u, nivel = fila
        return PerfilUsuarioSistema(
            cusclave=u.cusclave,
            cususuario=u.cususuario,
            cunivusu=u.cunivusu,
            cusnombre=u.cusnombre,
            cusapelli=u.cusapelli,
            cusemail=u.cusemail,
            cusalmace=u.cusalmace,
            custelef=u.custelef,
            cusactivo=u.cusactivo,
            cusfecult=u.cusfecult,
            nivel_descripcion=nivel,
        )

    async def permisos_activos(self, cusclave: str) -> Sequence[PermisoTarea]:
        # esdtarpe.select_related('tpconstar', 'tpconsusu', 'tpconsniv')
        #   .filter(tpconsusu=usuario, tppermiso=True)  -- sin ORDER BY, como Django
        stmt = (
            select(
                Esdtarpe.id,
                Esdtarpe.tpconstar,
                Esdtarpe.tpconsusu,
                Esdtarpe.tpconsniv,
                Esdtarpe.tppermiso,
                Esctarea.ctadescri,
                Escusuar.cusnombre,
                Esctarea.ctainterf,
                Esctarea.ctacomando,
                Esctarea.ctamodal,
                Esctarea.ctaedicio,
                Esctarea.ctaconsul,
            )
            .join(Esctarea, Esctarea.ctaclave == Esdtarpe.tpconstar)
            .join(Escnivus, Escnivus.cnuclave == Esdtarpe.tpconsniv)
            .join(Escusuar, Escusuar.cusclave == Esdtarpe.tpconsusu)
            .where(Esdtarpe.tpconsusu == cusclave, Esdtarpe.tppermiso.is_(True))
        )
        return [
            PermisoTarea(
                id=r.id,
                ctaclave=r.tpconstar,
                cusclave=r.tpconsusu,
                cnuclave=r.tpconsniv,
                tppermiso=r.tppermiso,
                ctadescri=r.ctadescri,
                cusnombre=r.cusnombre,
                ctainterf=r.ctainterf,
                ctacomando=r.ctacomando,
                ctamodal=r.ctamodal,
                ctaedicio=r.ctaedicio,
                ctaconsul=r.ctaconsul,
            )
            for r in await self._s.execute(stmt)
        ]

    async def tareas_permitidas(self, cusclave: str) -> frozenset[str]:
        # Regla de mis_tareas / usuarios_por_tarea: permiso del propio usuario
        # (nunca de la plantilla '000000').
        stmt = select(Esdtarpe.tpconstar).where(
            Esdtarpe.tpconsusu == cusclave,
            Esdtarpe.tpconsusu != CUSCLAVE_PLANTILLA,
            Esdtarpe.tppermiso.is_(True),
        )
        return frozenset(await self._s.scalars(stmt))
