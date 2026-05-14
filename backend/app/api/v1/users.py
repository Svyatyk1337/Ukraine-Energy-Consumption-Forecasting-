from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ...core.security import get_password_hash
from ...core.policy import policy_service
from ...dependencies import get_current_user
from ...models import get_db, User as DBUser
from ...db import get_connection
from ...schemas.user import UserCreate, UserRead

router = APIRouter(prefix="/v1/users", tags=["users"])


@router.post("/", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(
    user: UserCreate,
    db: Session = Depends(get_db),
    connection = Depends(get_connection),
    current_user = Depends(get_current_user),
) -> UserRead:
    """Create a new user using SQLAlchemy to avoid raw SQL and injection."""
    allowed = policy_service.is_allowed(current_user.role, "user_management", connection=connection)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to create users")

    existing = db.query(DBUser).filter(DBUser.username == user.username).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User already exists")

    obj = DBUser(username=user.username, full_name=user.full_name, hashed_password=get_password_hash(user.password), role=user.role)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return UserRead(username=obj.username, full_name=obj.full_name, role=obj.role)


@router.get("/", response_model=List[UserRead])
def list_users_endpoint(
    db: Session = Depends(get_db),
    connection = Depends(get_connection),
    current_user = Depends(get_current_user),
) -> List[UserRead]:
    """Return all users stored via SQLAlchemy. Access controlled via policy table."""
    allowed = policy_service.is_allowed(current_user.role, "user_management", connection=connection)
    if not allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to list users")

    rows = db.query(DBUser).order_by(DBUser.username).all()
    return [UserRead(username=r.username, full_name=r.full_name, role=r.role) for r in rows]
