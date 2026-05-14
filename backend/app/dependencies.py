import sqlite3
from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from starlette.concurrency import run_in_threadpool

from .core.security import decode_access_token
from .db import fetch_user_by_username, get_connection
from .schemas.auth import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/v1/auth/token")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="/v1/auth/token", auto_error=False)


async def get_current_user(
    token: str = Depends(oauth2_scheme), connection: sqlite3.Connection = Depends(get_connection)
) -> Optional[User]:
    try:
        payload = decode_access_token(token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Could not validate credentials"
        )
    username = payload.get("sub")
    role = payload.get("role")
    if not isinstance(username, str):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing user in token")
    if not isinstance(role, str):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing role in token")
    db_user = await run_in_threadpool(fetch_user_by_username, connection, username)
    if db_user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    email = db_user["email"] if "email" in db_user.keys() else None
    return User(username=username, full_name=db_user["full_name"], email=email, role=role)


async def get_current_user_optional(
    token: str | None = Depends(oauth2_scheme_optional),
    connection: sqlite3.Connection = Depends(get_connection),
) -> Optional[User]:
    if not token:
        return None

    try:
        payload = decode_access_token(token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Could not validate credentials"
        )

    username = payload.get("sub")
    role = payload.get("role")
    if not isinstance(username, str):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing user in token")
    if not isinstance(role, str):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing role in token")

    db_user = await run_in_threadpool(fetch_user_by_username, connection, username)
    if db_user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    email = db_user["email"] if "email" in db_user.keys() else None
    return User(username=username, full_name=db_user["full_name"], email=email, role=role)
