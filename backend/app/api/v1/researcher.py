from __future__ import annotations

from io import StringIO

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import PlainTextResponse
from starlette.concurrency import run_in_threadpool

from ...dependencies import get_current_user
from ...schemas.auth import User
from ...schemas.portal import ScenarioRequest
from ...services.portal import (
    build_researcher_change_points,
    build_researcher_decomposition,
    build_researcher_feature_importance,
    build_researcher_history,
    build_researcher_point_forecast,
    build_researcher_regime_features,
    build_researcher_overview,
    build_researcher_scenario_forecast,
    export_researcher_csv,
    researcher_api_markdown,
    researcher_methodology_markdown,
)

router = APIRouter(prefix="/v1/researcher", tags=["researcher"])


async def require_researcher(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role not in {"researcher", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Researcher access required",
        )
    return current_user


@router.get("/overview")
async def overview(_: User = Depends(require_researcher)) -> dict:
    return await run_in_threadpool(build_researcher_overview)


@router.get("/history/daily")
async def historical_daily(
    _: User = Depends(require_researcher),
    delay_days: int = Query(default=7, ge=1, le=30),
) -> dict:
    return await run_in_threadpool(build_researcher_history, delay_days)


@router.get("/export/csv")
async def export_csv(
    _: User = Depends(require_researcher),
    scope: str = Query(default="hourly", pattern="^(hourly|daily)$"),
    limit: int = Query(default=10000, ge=1, le=10000),
) -> Response:
    csv_text, filename = await run_in_threadpool(export_researcher_csv, scope, limit)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/analysis/feature-importance")
async def feature_importance(_: User = Depends(require_researcher)) -> dict:
    return await run_in_threadpool(build_researcher_feature_importance)


@router.get("/analysis/pelt")
async def pelt(_: User = Depends(require_researcher)) -> dict:
    return await run_in_threadpool(build_researcher_change_points)


@router.get("/analysis/decomposition")
async def decomposition(_: User = Depends(require_researcher)) -> dict:
    return await run_in_threadpool(build_researcher_decomposition)


@router.get("/analysis/regime-features")
async def regime_features(_: User = Depends(require_researcher)) -> dict:
    return await run_in_threadpool(build_researcher_regime_features)


@router.get("/forecast/base")
async def baseline_forecast(
    _: User = Depends(require_researcher),
    horizon_days: int = Query(default=14, ge=1, le=90),
) -> dict:
    return await run_in_threadpool(build_researcher_point_forecast, horizon_days)


@router.post("/forecast/scenario")
async def scenario_forecast(
    payload: ScenarioRequest,
    _: User = Depends(require_researcher),
) -> dict:
    return await run_in_threadpool(
        build_researcher_scenario_forecast,
        payload.multiplier,
        payload.horizon_days,
    )


@router.get("/docs/methodology", response_class=PlainTextResponse)
async def methodology(_: User = Depends(require_researcher)) -> str:
    return researcher_methodology_markdown()


@router.get("/docs/api", response_class=PlainTextResponse)
async def api_docs(_: User = Depends(require_researcher)) -> str:
    return researcher_api_markdown()