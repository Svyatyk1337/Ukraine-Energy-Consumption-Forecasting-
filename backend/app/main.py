from typing import Optional

from fastapi import Depends, FastAPI
from pydantic import BaseModel

from .api.v1 import auth as auth_router
from .api.v1 import policy as policy_router
from .db import init_db
from .dependencies import get_current_user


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
def public_trends(user: Optional[User] = Depends(get_current_user)) -> dict:
    """Return aggregated trends available to public users.

    Policy decisions (data delay, smoothing, rounding) are applied in the policy service.
    """
    # Temporary response
    return {"series": [], "meta": {"access": "public"}}


app.include_router(auth_router.router)
app.include_router(policy_router.router)
from .api.v1 import users as users_router

app.include_router(users_router.router)
