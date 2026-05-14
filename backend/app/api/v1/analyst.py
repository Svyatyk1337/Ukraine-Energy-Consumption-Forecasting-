from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import PlainTextResponse, Response, StreamingResponse
from starlette.concurrency import run_in_threadpool

from ...core.security import create_access_token, verify_password
from ...db import fetch_user_by_username, get_connection
from ...dependencies import get_current_user
from ...schemas.analyst import AnalystLoginRequest, PeltRequest, CausalImpactRequest, ForecastHorizonRequest
from ...schemas.auth import LoginRequest, Token, User, UserInDB
from ...services.role_portals import (
    analyst_dashboard,
    analyst_hourly_data,
    attack_details,
    causal_impact,
    export_analyst_csv,
    infrastructure_damage,
    model_feature_importance,
    multi_horizon_forecast,
    regime_features,
    structural_pelt,
)
from ...core.config import settings
from datetime import timedelta

router = APIRouter(prefix="/v1/analyst", tags=["analyst"])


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


def _lookup_username_by_email(email: str, connection) -> str | None:
    columns = {str(row[1]) for row in connection.execute("PRAGMA table_info(user)").fetchall()}
    if "email" not in columns:
        return None
    row = connection.execute("SELECT username FROM user WHERE email = ? LIMIT 1", (email,)).fetchone()
    if row is None:
        return None
    return str(row[0])


@router.post("/auth/login", response_model=Token)
async def login(payload: AnalystLoginRequest, connection=Depends(get_connection)):
    user = await run_in_threadpool(_load_user, payload.identifier, connection)
    if user is None:
        username = await run_in_threadpool(_lookup_username_by_email, payload.identifier, connection)
        if username is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username/email or password")
        user = await run_in_threadpool(_load_user, username, connection)

    if user is None or user.role not in {"analyst", "admin"}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Analyst access required")
    if not await run_in_threadpool(verify_password, payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username/email or password")
    token = create_access_token({"sub": user.username, "role": user.role}, expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES))
    return {"access_token": token, "token_type": "bearer"}


@router.get("/dashboard")
async def dashboard(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(analyst_dashboard)


@router.get("/data/hourly")
async def hourly_data(
    _: User = Depends(get_current_user),
    delay_hours: int = Query(default=24, ge=24, le=48),
    limit: int = Query(default=100000, ge=1, le=100000),
) -> dict:
    return await run_in_threadpool(analyst_hourly_data, delay_hours, limit)


@router.get("/data/attacks")
async def attacks(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(attack_details)


@router.get("/data/infrastructure-damage")
async def damage(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(infrastructure_damage)


@router.get("/export/csv")
async def export_csv(
    _: User = Depends(get_current_user),
    scope: str = Query(default="hourly", pattern="^(hourly|daily|attacks|damage)$"),
    limit: int = Query(default=100000, ge=1, le=100000),
) -> Response:
    csv_text, filename = await run_in_threadpool(export_analyst_csv, scope, limit)
    return Response(content=csv_text, media_type="text/csv", headers={"Content-Disposition": f'attachment; filename="{filename}"'})


@router.get("/analysis/feature-importance")
async def feature_importance(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(model_feature_importance)


@router.post("/analysis/pelt")
async def pelt(payload: PeltRequest, _: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(structural_pelt, payload.penalty, payload.model)


@router.get("/analysis/regime-features")
async def regime(_: User = Depends(get_current_user), threshold: float = Query(default=0.15, ge=0.01, le=1.0)) -> dict:
    return await run_in_threadpool(regime_features, threshold)


@router.post("/analysis/causal-impact")
async def impact(payload: CausalImpactRequest, _: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(causal_impact, payload.attack_id, payload.horizon_days)


@router.get("/forecast/1d")
async def forecast_1d(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(multi_horizon_forecast, 1)


@router.get("/forecast/7d")
async def forecast_7d(_: User = Depends(get_current_user)) -> dict:
    return await run_in_threadpool(multi_horizon_forecast, 7)


@router.get("/forecast/conformal-80")
async def conformal80(_: User = Depends(get_current_user)) -> dict:
    forecast = await run_in_threadpool(multi_horizon_forecast, 7)
    return {"horizon_days": 7, "series": forecast["point"], "intervals": forecast["intervals"]["80"]}


@router.get("/docs/api", response_class=PlainTextResponse)
async def docs_api(_: User = Depends(get_current_user)) -> str:
    return "Read-only analyst API endpoints: dashboard, hourly data, attacks, damage, export, pelt, regime, causal impact, forecast."
