from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from ...core.security import get_password_hash
from ...core.policy import policy_service
from ...dependencies import get_current_user
from ...models import get_db, User as DBUser
from ...db import get_connection
from ...schemas.user import UserCreate, UserRead
from ...schemas.user import UserUpdate
from ...core.security import get_password_hash


def _can_manage_users(current_user, connection) -> bool:
    # allow if admin, otherwise defer to policy table
    if getattr(current_user, "role", None) == "admin":
        return True
    return policy_service.is_allowed(current_user.role, "user_management", connection=connection)


def _create_user_sync(db: Session, user: UserCreate) -> UserRead:
    existing = db.query(DBUser).filter(DBUser.username == user.username).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User already exists")

    obj = DBUser(
        username=user.username,
        full_name=user.full_name,
        hashed_password=get_password_hash(user.password),
        role=user.role,
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return UserRead(username=obj.username, full_name=obj.full_name, role=obj.role)


def _list_users_sync(db: Session) -> List[UserRead]:
    rows = db.query(DBUser).order_by(DBUser.username).all()
    return [UserRead(username=r.username, full_name=r.full_name, role=r.role) for r in rows]


def _update_user_sync(db: Session, username: str, payload: UserUpdate) -> UserRead:
    obj = db.query(DBUser).filter(DBUser.username == username).first()
    if not obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if payload.full_name is not None:
        obj.full_name = payload.full_name
    if payload.role is not None:
        obj.role = payload.role
    if payload.password is not None:
        obj.hashed_password = get_password_hash(payload.password)

    db.commit()
    db.refresh(obj)
    return UserRead(username=obj.username, full_name=obj.full_name, role=obj.role)


def _delete_user_sync(db: Session, username: str) -> None:
    obj = db.query(DBUser).filter(DBUser.username == username).first()
    if not obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    db.delete(obj)
    db.commit()

router = APIRouter(prefix="/v1/users", tags=["users"])


@router.post("/", response_model=UserRead, status_code=status.HTTP_201_CREATED)
async def create_user(
    user: UserCreate,
    db: Session = Depends(get_db),
    connection = Depends(get_connection),
    current_user = Depends(get_current_user),
) -> UserRead:
    """Create a new user using SQLAlchemy to avoid raw SQL and injection."""
    allowed = await run_in_threadpool(_can_manage_users, current_user, connection)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to create users")

    return await run_in_threadpool(_create_user_sync, db, user)


@router.get("/", response_model=List[UserRead])
async def list_users_endpoint(
    db: Session = Depends(get_db),
    connection = Depends(get_connection),
    current_user = Depends(get_current_user),
) -> List[UserRead]:
    """Return all users stored via SQLAlchemy. Access controlled via policy table."""
    allowed = await run_in_threadpool(_can_manage_users, current_user, connection)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to list users")

    return await run_in_threadpool(_list_users_sync, db)


@router.put("/{username}", response_model=UserRead)
async def update_user(
    username: str,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    connection = Depends(get_connection),
    current_user = Depends(get_current_user),
):
    """Update user's role, full_name, or password. Admins or roles with `user_management` allowed."""
    allowed = await run_in_threadpool(_can_manage_users, current_user, connection)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to update users")

    return await run_in_threadpool(_update_user_sync, db, username, payload)


@router.delete("/{username}", status_code=204)
async def delete_user(
    username: str,
    db: Session = Depends(get_db),
    connection = Depends(get_connection),
    current_user = Depends(get_current_user),
):
    """Delete user. Admins or roles with `user_management` allowed."""
    allowed = await run_in_threadpool(_can_manage_users, current_user, connection)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete users")

    await run_in_threadpool(_delete_user_sync, db, username)
    return None
