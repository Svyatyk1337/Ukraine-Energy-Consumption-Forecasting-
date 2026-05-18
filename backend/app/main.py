from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from .api.v1 import auth as auth_router
from .api.v1 import analyst as analyst_router
from .api.v1 import planner as planner_router
from .api.v1 import policy as policy_router
from .api.v1 import models as models_router
from .api.v1 import forecast as forecast_router
from .db import get_connection, init_db
from .api.v1 import public as public_router
from .api.v1 import researcher as researcher_router


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Initialize the local SQLite database before handling requests."""
    await run_in_threadpool(init_db)
    yield


app = FastAPI(title="Energy Forecasting API", lifespan=lifespan)

# Add CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173", "http://127.0.0.1:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


app.include_router(auth_router.router)
app.include_router(analyst_router.router)
app.include_router(planner_router.router)
app.include_router(policy_router.router)
app.include_router(models_router.router)
app.include_router(forecast_router.router)
app.include_router(public_router.router)
app.include_router(researcher_router.router)
from .api.v1 import admin_policy as admin_policy_router
app.include_router(admin_policy_router.router)
from .api.v1 import users as users_router

app.include_router(users_router.router)
