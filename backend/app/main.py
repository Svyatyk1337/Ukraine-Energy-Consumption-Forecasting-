from typing import Optional
import sqlite3

from fastapi import Depends, FastAPI, HTTPException, Query, status
from pydantic import BaseModel

from .api.v1 import auth as auth_router
from .api.v1 import policy as policy_router
from .api.v1 import models as models_router
from .core.policy import policy_service
from .db import get_connection, init_db
from .dependencies import get_current_user_optional


class User(BaseModel):
    username: str
    role: str


app = FastAPI(title="Energy Forecasting API")


@app.on_event("startup")
def startup() -> None:
    """Initialize the local SQLite database before handling requests."""
    init_db()


@app.get("/health")
def health() -> dict:
    """Health check endpoint."""
    return {"status": "ok"}


@app.get("/v1/public/trends")
def public_trends(
    feature: str = Query(default="aggregated_trends"),
    granularity: Optional[str] = Query(default=None),
    connection: sqlite3.Connection = Depends(get_connection),
    user: Optional[User] = Depends(get_current_user_optional),
) -> dict:
    role = user.role if user else "public"
    policy_result = policy_service.apply_policy(
        role,
        {"feature": feature, "granularity": granularity},
        connection=connection,
    )
    if not policy_result.get("allowed", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role '{role}' is not allowed to access feature '{feature}'",
        )

    return {
        "series": [],
        "meta": {
            "access": role,
            "feature": feature,
            "policy": policy_result,
        },
    }


app.include_router(auth_router.router)
app.include_router(policy_router.router)
app.include_router(models_router.router)
from .api.v1 import admin_policy as admin_policy_router
app.include_router(admin_policy_router.router)
from .api.v1 import users as users_router

app.include_router(users_router.router)
