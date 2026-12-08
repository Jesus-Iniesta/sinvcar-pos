"""GET /api/v2/health: comprueba PostgreSQL (SELECT 1) y Redis (PING)."""

import asyncio
import logging
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Request, Response, status
from pydantic import BaseModel
from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine

from app.core.node import NodeRole, get_node_role
from app.core.redis import get_redis

logger = logging.getLogger(__name__)

CHECK_TIMEOUT_SECONDS = 2.0

CheckStatus = Literal["ok", "error"]

router = APIRouter(tags=["health"])


class HealthOut(BaseModel):
    status: CheckStatus
    database: CheckStatus
    redis: CheckStatus
    node_role: NodeRole


async def _check_database(engine: AsyncEngine) -> CheckStatus:
    try:
        async with asyncio.timeout(CHECK_TIMEOUT_SECONDS), engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception:
        logger.exception("Health: PostgreSQL no responde")
        return "error"
    return "ok"


async def _check_redis(redis: Redis) -> CheckStatus:
    try:
        async with asyncio.timeout(CHECK_TIMEOUT_SECONDS):
            await redis.ping()
    except Exception:
        logger.exception("Health: Redis no responde")
        return "error"
    return "ok"


@router.get(
    "/health",
    response_model=HealthOut,
    responses={status.HTTP_503_SERVICE_UNAVAILABLE: {"model": HealthOut}},
)
async def health(
    request: Request,
    response: Response,
    redis: Annotated[Redis, Depends(get_redis)],
    node_role: Annotated[NodeRole, Depends(get_node_role)],
) -> HealthOut:
    database, redis_status = await asyncio.gather(
        _check_database(request.app.state.engine), _check_redis(redis)
    )
    healthy = database == "ok" and redis_status == "ok"
    if not healthy:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return HealthOut(
        status="ok" if healthy else "error",
        database=database,
        redis=redis_status,
        node_role=node_role,
    )
