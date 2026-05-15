from __future__ import annotations

from functools import lru_cache
from io import BytesIO
from pathlib import Path
from typing import Any

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from backend.app.ml import model_manager
from backend.ml.ml_data import build_daily_consumption, build_hourly_consumption, build_hourly_model_matrix, load_raw_data
from backend.ml.ml_regime import build_regime_features, detect_change_points

ROOT_DIR = Path(__file__).resolve().parents[3]
PUBLIC_DATA_PATH = ROOT_DIR / "data" / "filtered_spozhyvannya_no_zakachka_GAES.csv"
PUBLIC_WATERMARK = "Energy Map Public"
RESEARCH_WATERMARK = "Energy Map Research"


@lru_cache(maxsize=1)
def get_raw_frame() -> pd.DataFrame:
    return load_raw_data(str(PUBLIC_DATA_PATH))


@lru_cache(maxsize=1)
def get_hourly_series() -> pd.Series:
    return build_hourly_consumption(get_raw_frame()).dropna()


@lru_cache(maxsize=1)
def get_daily_series() -> pd.Series:
    return build_daily_consumption(get_raw_frame()).dropna()


def _series_points(series: pd.Series, *, value_name: str = "value") -> list[dict[str, Any]]:
    return [
        {"date": pd.Timestamp(index).isoformat(), value_name: float(value)}
        for index, value in series.dropna().items()
    ]


def _fit_linear_forecast(series: pd.Series, periods: int, freq: str) -> pd.Series:
    clean = series.dropna()
    if clean.empty:
        return pd.Series(dtype="float64")

    x = np.arange(len(clean), dtype=float)
    slope, intercept = np.polyfit(x, clean.to_numpy(dtype=float), 1)
    future_x = np.arange(len(clean), len(clean) + periods, dtype=float)
    future_values = slope * future_x + intercept
    future_index = pd.date_range(clean.index[-1] + pd.tseries.frequencies.to_offset(freq), periods=periods, freq=freq)
    return pd.Series(future_values, index=future_index)


def _draw_watermark(fig: plt.Figure, text: str) -> None:
    fig.text(0.99, 0.015, text, ha="right", va="bottom", fontsize=10, color="white", alpha=0.42)


def _render_public_chart(chart_name: str) -> bytes:
    daily = get_daily_series()
    weekly = daily.resample("W-MON").sum().dropna()

    fig, ax = plt.subplots(figsize=(12, 6), dpi=160)
    fig.patch.set_facecolor("#0f172a")
    ax.set_facecolor("#111827")

    if chart_name == "weekly-trends":
        smoothed = weekly.rolling(window=4, min_periods=1).mean().shift(4).dropna()
        forecast = _fit_linear_forecast(smoothed, periods=12, freq="W-MON")
        ax.plot(smoothed.index, smoothed.values, color="#38bdf8", linewidth=2.5, label="Smoothed trend")
        if not forecast.empty:
            ax.plot(forecast.index, forecast.values, color="#c084fc", linewidth=2.2, linestyle="--", label="Baseline forecast")
        ax.set_title("Weekly Energy Trend", color="white", pad=18)
        ax.set_ylabel("Consumption", color="#cbd5e1")
        ax.legend(facecolor="#111827", edgecolor="#475569", labelcolor="white")
    elif chart_name == "seasonal-patterns":
        monthly = daily.groupby(daily.index.month).mean()
        yearly = daily.groupby(daily.index.year).sum()
        ax.bar(monthly.index, monthly.values, color="#60a5fa", alpha=0.85, label="Monthly average")
        ax.plot(yearly.index, yearly.values / 10.0, color="#f472b6", marker="o", linewidth=2, label="Yearly total (scaled)")
        ax.set_xticks(range(1, 13))
        ax.set_xlabel("Month", color="#cbd5e1")
        ax.set_title("Seasonal Consumption Patterns", color="white", pad=18)
        ax.legend(facecolor="#111827", edgecolor="#475569", labelcolor="white")
    elif chart_name == "baseline-forecast":
        forecast = _fit_linear_forecast(weekly, periods=12, freq="W-MON")
        ax.plot(weekly.index, weekly.values, color="#38bdf8", linewidth=2.2, label="Historical weekly consumption")
        ax.plot(forecast.index, forecast.values, color="#f59e0b", linewidth=2.2, linestyle="--", label="Baseline point forecast")
        ax.set_title("Baseline Weekly Forecast", color="white", pad=18)
        ax.legend(facecolor="#111827", edgecolor="#475569", labelcolor="white")
    else:
        raise ValueError(f"Unknown public chart: {chart_name}")

    ax.grid(True, color="#334155", alpha=0.35)
    ax.tick_params(colors="#cbd5e1")
    for spine in ax.spines.values():
        spine.set_color("#475569")

    _draw_watermark(fig, PUBLIC_WATERMARK)
    buffer = BytesIO()
    fig.tight_layout()
    fig.savefig(buffer, format="png", bbox_inches="tight", facecolor=fig.get_facecolor())
    plt.close(fig)
    buffer.seek(0)
    return buffer.getvalue()


def build_public_overview() -> dict[str, Any]:
    raw = get_raw_frame()
    hourly = get_hourly_series()
    daily = get_daily_series()
    weekly = daily.resample("W-MON").sum().dropna()

    return {
        "data_range": {
            "start": hourly.index.min().isoformat(),
            "end": hourly.index.max().isoformat(),
            "days": int((hourly.index.max() - hourly.index.min()).days) + 1,
        },
        "summary": {
            "records": int(len(raw)),
            "hourly_points": int(len(hourly)),
            "daily_points": int(len(daily)),
            "weekly_points": int(len(weekly)),
            "min_daily_consumption": float(daily.min()),
            "avg_daily_consumption": float(daily.mean()),
            "peak_daily_consumption": float(daily.max()),
        },
    }


def build_public_weekly_trends() -> dict[str, Any]:
    daily = get_daily_series()
    weekly = daily.resample("W-MON").sum().dropna()
    smoothed = weekly.rolling(window=4, min_periods=1).mean().shift(4).dropna()

    return {
        "series": _series_points(smoothed),
        "meta": {
            "granularity": "weekly",
            "smoothing_window_weeks": 4,
            "delay_days": 30,
            "label": "smoothed weekly trend",
        },
    }


def build_public_seasonal_patterns() -> dict[str, Any]:
    daily = get_daily_series()
    monthly = daily.groupby(daily.index.month).mean()
    yearly = daily.groupby(daily.index.year).sum()

    return {
        "monthly": [{"month": int(month), "value": float(value)} for month, value in monthly.items()],
        "yearly": [{"year": int(year), "value": float(value)} for year, value in yearly.items()],
    }


def build_public_baseline_forecast(horizon_weeks: int = 12) -> dict[str, Any]:
    weekly = get_daily_series().resample("W-MON").sum().dropna()
    forecast = _fit_linear_forecast(weekly, periods=horizon_weeks, freq="W-MON")

    return {
        "horizon_weeks": horizon_weeks,
        "series": _series_points(forecast),
        "meta": {
            "intervals": False,
            "type": "baseline point forecast",
        },
    }


def render_public_chart(chart_name: str) -> bytes:
    return _render_public_chart(chart_name)


def build_researcher_history(delay_days: int = 7, limit: int = 10000) -> dict[str, Any]:
    daily = get_daily_series().sort_index()
    cutoff = daily.index.max() - pd.Timedelta(days=delay_days)
    delayed = daily.loc[:cutoff].tail(limit)

    return {
        "delay_days": delay_days,
        "available_until": cutoff.isoformat(),
        "series": _series_points(delayed),
    }


def build_researcher_overview() -> dict[str, Any]:
    daily = get_daily_series().sort_index()
    delayed_cutoff = daily.index.max() - pd.Timedelta(days=7)
    latest_window = daily.tail(30)

    return {
        "range": {
            "start": daily.index.min().isoformat(),
            "end": daily.index.max().isoformat(),
        },
        "summary": {
            "daily_points": int(len(daily)),
            "latest_30d_mean": float(latest_window.mean()),
            "latest_30d_max": float(latest_window.max()),
            "delayed_until": delayed_cutoff.isoformat(),
        },
        "access": {
            "delay_days": 7,
            "export_row_limit": 10000,
        },
    }


def export_researcher_csv(scope: str = "hourly", limit: int = 10000) -> tuple[str, str]:
    raw = get_raw_frame().copy()
    if scope == "daily":
        daily = get_daily_series().tail(limit).reset_index()
        daily.columns = ["date", "amount"]
        csv_text = daily.to_csv(index=False)
        filename = f"daily_consumption_{limit}.csv"
        return csv_text, filename

    hourly = get_hourly_series().tail(limit).reset_index()
    hourly.columns = ["timestamp", "amount"]
    csv_text = hourly.to_csv(index=False)
    filename = f"hourly_consumption_{limit}.csv"
    return csv_text, filename


def _feature_importance_from_model() -> list[dict[str, Any]]:
    raw = get_raw_frame()
    columns = list(build_hourly_model_matrix(raw).columns)
    model = model_manager.load("final_xgb_model")

    if hasattr(model, "get_booster"):
        booster = model.get_booster()
        score_map = booster.get_score(importance_type="gain")
        values = {columns[int(key[1:])]: float(value) for key, value in score_map.items() if key.startswith("f") and key[1:].isdigit() and int(key[1:]) < len(columns)}
    elif hasattr(model, "get_score"):
        score_map = model.get_score(importance_type="gain")
        values = {columns[int(key[1:])]: float(value) for key, value in score_map.items() if key.startswith("f") and key[1:].isdigit() and int(key[1:]) < len(columns)}
    elif hasattr(model, "feature_importances_"):
        importances = np.asarray(model.feature_importances_, dtype=float)
        values = {column: float(importance) for column, importance in zip(columns, importances)}
    else:
        values = {}

    ranked = sorted(values.items(), key=lambda item: item[1], reverse=True)
    return [{"feature": feature, "importance": importance} for feature, importance in ranked[:20]]


def build_researcher_feature_importance() -> dict[str, Any]:
    data = _feature_importance_from_model()
    return {
        "model": "final_xgb_model",
        "series": data,
        "meta": {
            "metric": "gain",
            "top_n": len(data),
        },
    }


def build_researcher_change_points() -> dict[str, Any]:
    daily = get_daily_series()
    change_points = detect_change_points(daily)
    return {
        "count": len(change_points),
        "points": [point.isoformat() for point in change_points],
    }


def build_researcher_decomposition() -> dict[str, Any]:
    daily = get_daily_series()
    trend = daily.rolling(window=14, min_periods=1).mean()
    seasonal = daily.groupby(daily.index.dayofweek).transform("mean") - daily.mean()
    residual = daily - trend - seasonal

    return {
        "series": {
            "observed": _series_points(daily),
            "trend": _series_points(trend),
            "seasonal": _series_points(seasonal),
            "residual": _series_points(residual),
        }
    }


def build_researcher_regime_features() -> dict[str, Any]:
    daily = get_daily_series()
    regime = build_regime_features(daily)
    compact = regime.reset_index().rename(columns={"index": "date"})
    compact["date"] = pd.to_datetime(compact["date"]).dt.date.astype(str)

    summary = (
        regime["regime_id"]
        .value_counts()
        .sort_index()
        .rename_axis("regime_id")
        .reset_index(name="days")
        .to_dict(orient="records")
    )

    return {
        "summary": summary,
        "series": compact.to_dict(orient="records"),
    }


def build_researcher_point_forecast(horizon_days: int = 14) -> dict[str, Any]:
    daily = get_daily_series()
    forecast = _fit_linear_forecast(daily, periods=horizon_days, freq="D")

    return {
        "horizon_days": horizon_days,
        "series": _series_points(forecast),
        "meta": {
            "type": "point forecast",
            "model": "baseline_linear_trend",
        },
    }


def build_researcher_scenario_forecast(multiplier: float, horizon_days: int = 14) -> dict[str, Any]:
    baseline = build_researcher_point_forecast(horizon_days=horizon_days)
    scenario_series = [
        {"date": item["date"], "value": float(item["value"] * multiplier)}
        for item in baseline["series"]
    ]
    return {
        "multiplier": multiplier,
        "baseline": baseline["series"],
        "scenario": scenario_series,
    }


def researcher_methodology_markdown() -> str:
    return """# Research Methodology\n\n- Historical data is built from the local CSV energy feed.\n- Daily history is delayed by 7 days to simulate publication lag.\n- Feature importance comes from the production XGBoost model.\n- Change points use PELT change-point detection.\n- Regime features are derived from daily consumption and regime boundaries.\n- Forecasts are baseline point forecasts, with scenario multipliers for hypothesis testing.\n"""


def researcher_api_markdown() -> str:
    return """# API Documentation\n\n## Public\n- GET /v1/public/overview\n- GET /v1/public/trends\n- GET /v1/public/weekly-trends\n- GET /v1/public/seasonal-patterns\n- GET /v1/public/forecast/baseline\n- GET /v1/public/charts/{chart_name}.png\n\n## Researcher\n- GET /v1/researcher/overview\n- GET /v1/researcher/history/daily\n- GET /v1/researcher/export/csv\n- GET /v1/researcher/analysis/feature-importance\n- GET /v1/researcher/analysis/pelt\n- GET /v1/researcher/analysis/decomposition\n- GET /v1/researcher/analysis/regime-features\n- GET /v1/researcher/forecast/base\n- POST /v1/researcher/forecast/scenario\n- GET /v1/researcher/docs/methodology\n- GET /v1/researcher/docs/api\n"""