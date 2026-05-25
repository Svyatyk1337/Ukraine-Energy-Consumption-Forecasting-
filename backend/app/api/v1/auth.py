from datetime import timedelta
import sqlite3

from fastapi import APIRouter, Depends, HTTPException, status
from starlette.concurrency import run_in_threadpool

from ...core.config import settings
from ...core.security import get_password_hash
from ...core.security import create_access_token, verify_password
from ...db import fetch_user_by_username, get_connection, insert_user
from ...dependencies import get_current_user
from ...schemas.auth import LoginRequest, RegisterRequest, Token, User, UserInDB

router = APIRouter(prefix="/v1/auth", tags=["auth"])


def get_user(username: str, connection: sqlite3.Connection) -> UserInDB | None:
    """Load a user from the SQLite database by username."""
    row = fetch_user_by_username(connection, username)
    if row is None:
        return None
    email = row["email"] if "email" in row.keys() else None
    return UserInDB(
        username=row["username"],
        full_name=row["full_name"],
        email=email,
        hashed_password=row["hashed_password"],
        role=row["role"],
    )


@router.post("/token", response_model=Token)
async def login_for_access_token(
    login: LoginRequest, connection: sqlite3.Connection = Depends(get_connection)
):
    user = await run_in_threadpool(get_user, login.username, connection)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    password_ok = await run_in_threadpool(verify_password, login.password, user.hashed_password)
    if not password_ok:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username, "role": user.role}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
async def register_user(
    payload: RegisterRequest, connection: sqlite3.Connection = Depends(get_connection)
):
    existing = await run_in_threadpool(get_user, payload.username, connection)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already exists",
        )

    try:
        created_row = await run_in_threadpool(
            insert_user,
            connection,
            username=payload.username,
            full_name=payload.full_name,
            email=payload.email,
            hashed_password=get_password_hash(payload.password),
            role="user",
        )
    except sqlite3.IntegrityError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User already exists",
        ) from exc

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": created_row["username"], "role": created_row["role"]},
        expires_delta=access_token_expires,
    )
    return {"access_token": access_token, "token_type": "bearer"}


@router.get("/me", response_model=User)
async def read_users_me(current_user: User = Depends(get_current_user)):
    """Return the authenticated user profile."""
    return current_user
