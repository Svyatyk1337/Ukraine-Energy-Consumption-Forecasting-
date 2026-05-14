import sqlite3
from typing import Optional

from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordBearer
from starlette.concurrency import run_in_threadpool

from ...core.policy import policy_service
from ...schemas.auth import User
from ...db import get_connection
from ...dependencies import get_current_user_optional

router = APIRouter(prefix="/v1/policy", tags=["policy"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/v1/auth/token")


@router.post("/check")
async def check_policy(
    granularity: Optional[str] = None,
    feature: Optional[str] = None,
    connection: sqlite3.Connection = Depends(get_connection),
    user: Optional[User] = Depends(get_current_user_optional),
):
    role = user.role if user else "public"
    result = await run_in_threadpool(
        policy_service.apply_policy,
        role,
        {"granularity": granularity, "feature": feature},
        connection,
    )
    return result
