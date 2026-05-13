from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordBearer
from typing import Optional

from ...core.policy import policy_service
from ...schemas.auth import User
from ...dependencies import get_current_user

router = APIRouter(prefix="/v1/policy", tags=["policy"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/v1/auth/token")


@router.post("/check")
async def check_policy(
    granularity: Optional[str] = None,
    feature: Optional[str] = None,
    user: Optional[User] = Depends(get_current_user),
):
    role = user.role if user else "public"
    result = policy_service.apply_policy(role, {"granularity": granularity, "feature": feature})
    return result
