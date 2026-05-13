from typing import List
import sqlite3

from fastapi import APIRouter, Depends, HTTPException, status

from ...core.security import get_password_hash
from ...core.policy import policy_service
from ...db import fetch_user_by_username, get_connection, insert_user, list_users
from ...dependencies import get_current_user
from ...schemas.auth import User as AuthUser
from ...schemas.user import UserCreate, UserRead

router = APIRouter(prefix="/v1/users", tags=["users"])


@router.post("/", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(
    user: UserCreate,
    connection: sqlite3.Connection = Depends(get_connection),
    current_user: AuthUser = Depends(get_current_user),
) -> UserRead:
    """Create a new user in the project database."""
    allowed = policy_service.is_allowed(current_user.role, "user_management", connection=connection)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to create users")

    existing = fetch_user_by_username(connection, user.username)
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User already exists")

    row = insert_user(
        connection,
        username=user.username,
        full_name=user.full_name,
        hashed_password=get_password_hash(user.password),
        role=user.role,
    )
    return UserRead(username=row["username"], full_name=row["full_name"], role=row["role"])


@router.get("/", response_model=List[UserRead])
def list_users_endpoint(
    connection: sqlite3.Connection = Depends(get_connection),
    current_user: AuthUser = Depends(get_current_user),
) -> List[UserRead]:
    """Return all users stored in the project database.

    Access is guarded by the DB-backed policy table. If the caller's role is not
    allowed to list users a `403` is returned.
    """
    allowed = policy_service.is_allowed(current_user.role, "user_management", connection=connection)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to list users")

    rows = list_users(connection)
    return [UserRead(username=row["username"], full_name=row["full_name"], role=row["role"]) for row in rows]
