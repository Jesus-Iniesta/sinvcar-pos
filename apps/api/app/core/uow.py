"""Unit of Work: un caso de uso = una transacción."""

from types import TracebackType
from typing import Annotated, Self

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession, AsyncSessionTransaction

from app.core.db import get_session


class UnitOfWork:
    """Envuelve una transacción de la sesión de la petición.

    Uso dentro de un caso de uso:

        async with uow:
            ...  # lecturas y escrituras
        # commit al salir sin errores; rollback si hubo excepción
    """

    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self._tx: AsyncSessionTransaction | None = None

    async def __aenter__(self) -> Self:
        if self._tx is not None:
            raise RuntimeError("La UnitOfWork ya está activa")
        self._tx = self.session.begin()
        await self._tx.__aenter__()
        return self

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        tb: TracebackType | None,
    ) -> None:
        tx, self._tx = self._tx, None
        if tx is not None:
            await tx.__aexit__(exc_type, exc, tb)


def get_uow(session: Annotated[AsyncSession, Depends(get_session)]) -> UnitOfWork:
    return UnitOfWork(session)
