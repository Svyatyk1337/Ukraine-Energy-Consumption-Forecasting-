from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import PlainTextResponse, Response
from starlette.concurrency import run_in_threadpool

from ...core.config import settings
from ...core.security import create_access_token, verify_password
from ...core.two_factor import create_two_factor_challenge, verify_two_factor_challenge
from ...db import fetch_user_by_username, get_connection
from ...dependencies import get_current_user
from ...schemas.auth import User, UserInDB
from ...schemas.planner import PlannerLoginRequest, TwoFactorVerifyRequest, ScenarioCreateRequest
from ...services.role_portals import (
    planner_current_state,
    planner_dashboard,
    planner_hourly_forecast,
    planner_reports,
    scenario_compare,
    scenario_create,
    scenario_list,
)
from datetime import timedelta

router = APIRouter(prefix="/v1/planner", tags=["planner"])


def _load_user(username: str, connection) -> UserInDB | None:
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


@router.post("/auth/login")
async def login(payload: PlannerLoginRequest, connection=Depends(get_connection)):
    user = await run_in_threadpool(_load_user, payload.username, connection)
    if user is None or user.role not in {"planner", "admin"}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Planner access required")
    if not await run_in_threadpool(verify_password, payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or password")

    challenge = create_two_factor_challenge(user.username)
    return {"requires_2fa": True, "challenge": challenge, "message": "Use the returned local-demo code to verify 2FA."}


@router.post("/auth/verify-2fa")
async def verify_2fa(payload: TwoFactorVerifyRequest):
    username = verify_two_factor_challenge(payload.challenge_id, payload.code)
    if username is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired 2FA challenge")
    token = create_access_token({"sub": username, "role": "planner"}, expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    return {"access_token": token, "token_type": "bearer"}


@router.get("/dashboard")
async def dashboard(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(planner_dashboard)


@router.get("/monitoring/current-state")
async def current_state(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(planner_current_state)


@router.get("/forecast/hourly")
async def hourly_forecast(_: User = Depends(get_current_user), horizon_hours: int = Query(default=24, ge=1, le=72)) -> dict:
    return await run_in_threadpool(planner_hourly_forecast, horizon_hours)


@router.get("/scenarios")
async def list_scenarios(_: User = Depends(get_current_user)) -> list[dict]:
    return await run_in_threadpool(scenario_list)


@router.post("/scenarios")
async def create_scenario(payload: ScenarioCreateRequest, _: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(scenario_create, payload.name, payload.attacks, payload.temperature, payload.import_export)


@router.get("/scenarios/compare")
async def compare_scenarios(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(scenario_compare)


@router.get("/reports/{period}")
async def reports(period: str, export_format: str = Query(default="pdf", pattern="^(pdf|csv)$"), _: User = Depends(get_current_user)) -> Response:
    if period not in {"weekly", "monthly"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Period must be weekly or monthly")
    payload, media_type, filename = await run_in_threadpool(planner_reports, period, export_format)
    return Response(content=payload, media_type=media_type, headers={"Content-Disposition": f'attachment; filename="{filename}"'})


@router.get("/docs/api", response_class=PlainTextResponse)
async def docs_api(_: User = Depends(get_current_user)) -> str:
    return "Read-only planner API endpoints: dashboard, monitoring, hourly forecast, scenarios, reports."
