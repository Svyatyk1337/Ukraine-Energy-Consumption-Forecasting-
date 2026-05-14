from __future__ import annotations

from io import BytesIO

from fastapi import APIRouter, HTTPException, Query, status
from fastapi.responses import PlainTextResponse, StreamingResponse
from starlette.concurrency import run_in_threadpool

from ...services.portal import (
    build_public_baseline_forecast,
    build_public_overview,
    build_public_seasonal_patterns,
    build_public_weekly_trends,
    render_public_chart,
)

router = APIRouter(prefix="/v1/public", tags=["public"])


@router.get("/overview")
async def overview() -> dict:
    return await run_in_threadpool(build_public_overview)


@router.get("/trends")
async def trends() -> dict:
    return await run_in_threadpool(build_public_weekly_trends)


@router.get("/weekly-trends")
async def weekly_trends() -> dict:
    return await run_in_threadpool(build_public_weekly_trends)


@router.get("/seasonal-patterns")
async def seasonal_patterns() -> dict:
    return await run_in_threadpool(build_public_seasonal_patterns)


@router.get("/forecast/baseline")
async def baseline_forecast(horizon_weeks: int = Query(default=12, ge=1, le=52)) -> dict:
    return await run_in_threadpool(build_public_baseline_forecast, horizon_weeks)


@router.get("/charts/{chart_name}.png")
async def chart_png(chart_name: str):
    try:
        payload = await run_in_threadpool(render_public_chart, chart_name)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc

    return StreamingResponse(
        BytesIO(payload),
        media_type="image/png",
        headers={"Content-Disposition": f'inline; filename="{chart_name}.png"'},
    )


@router.get("/docs/readme", response_class=PlainTextResponse)
async def public_docs() -> str:
    return "Public landing data endpoints are available without authentication."