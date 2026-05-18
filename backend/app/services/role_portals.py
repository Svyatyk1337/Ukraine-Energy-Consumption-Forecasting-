from __future__ import annotations

from collections import Counter
from dataclasses import asdict, dataclass
from datetime import datetime, timedelta, timezone
from io import BytesIO, StringIO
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


@dataclass(frozen=True)
class EventRecord:
    id: int
    date: str
    severity: float
    label: str


@dataclass(frozen=True)
class ScenarioRecord:
    id: int
    name: str
    attacks: int
    temperature: float
    import_export: float
    created_at: str


_SCENARIOS: list[ScenarioRecord] = []


def _load_raw() -> pd.DataFrame:
    return load_raw_data(str(PUBLIC_DATA_PATH))


def _hourly() -> pd.Series:
    return build_hourly_consumption(_load_raw()).dropna()


def _daily() -> pd.Series:
    return build_daily_consumption(_load_raw()).dropna()


def _points(series: pd.Series, value_name: str = "value") -> list[dict[str, Any]]:
    result = []
    for idx, value in series.items():
        if pd.isna(value):
            continue
        try:
            fval = float(value)
            if np.isnan(fval) or np.isinf(fval):
                continue
            result.append({"date": pd.Timestamp(idx).isoformat(), value_name: fval})
        except (ValueError, OverflowError):
            continue
    return result


def _forecast_linear(series: pd.Series, periods: int, freq: str) -> pd.Series:
    clean = series.dropna()
    if clean.empty:
        return pd.Series(dtype="float64")
    x = np.arange(len(clean), dtype=float)
    slope, intercept = np.polyfit(x, clean.to_numpy(dtype=float), 1)
    future_x = np.arange(len(clean), len(clean) + periods, dtype=float)
    future_values = slope * future_x + intercept
    future_index = pd.date_range(clean.index[-1] + pd.tseries.frequencies.to_offset(freq), periods=periods, freq=freq)
    return pd.Series(future_values, index=future_index)


def _conformal_band(predictions: pd.Series, series: pd.Series, quantile: float = 0.8) -> dict[str, list[dict[str, Any]]]:
    residuals = (series - series.rolling(window=14, min_periods=1).mean()).dropna().abs()
    if residuals.empty:
        residual_width = float(series.std(ddof=0) or 1.0)
    else:
        residual_width = float(residuals.quantile(quantile))
    
    # Ensure no NaN values in predictions before creating bands
    lower = (predictions - residual_width).fillna(0)
    upper = (predictions + residual_width).fillna(0)
    return {"lower": _points(lower), "upper": _points(upper)}


def _render_report_pdf(title: str, series: pd.Series, output_path: Path | None = None) -> bytes:
    fig, ax = plt.subplots(figsize=(11, 6), dpi=150)
    fig.patch.set_facecolor("white")
    ax.plot(series.index, series.values, color="#1d4ed8", linewidth=2)
    ax.set_title(title)
    ax.grid(True, alpha=0.25)
    fig.text(0.99, 0.02, "Energy Map Planner", ha="right", va="bottom", fontsize=10, alpha=0.45)
    buffer = BytesIO()
    fig.tight_layout()
    fig.savefig(buffer, format="pdf", bbox_inches="tight")
    plt.close(fig)
    buffer.seek(0)
    data = buffer.getvalue()
    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_bytes(data)
    return data


def analyst_dashboard() -> dict[str, Any]:
    hourly = _hourly()
    daily = _daily()
    return {
        "summary": {
            "hourly_points": int(len(hourly)),
            "daily_points": int(len(daily)),
            "delay_hours_range": [24, 48],
            "attack_events": int(len(_attack_events())),
            "infrastructure_damage_estimate": float(sum(item["damage"] for item in _damage_table())),
        },
        "access": {"email_login": True, "export_csv_rows": 100000},
    }


def analyst_hourly_data(delay_hours: int = 24, limit: int = 100000) -> dict[str, Any]:
    hourly = _hourly().sort_index()
    delayed = hourly.loc[: hourly.index.max() - pd.Timedelta(hours=delay_hours)].tail(limit)
    return {"delay_hours": delay_hours, "series": _points(delayed), "meta": {"max_rows": limit}}


def _attack_events() -> list[dict[str, Any]]:
    daily = _daily().sort_index()
    change_points = detect_change_points(daily)
    events: list[dict[str, Any]] = []
    for idx, point in enumerate(change_points, start=1):
        window = daily.loc[point - pd.Timedelta(days=3) : point + pd.Timedelta(days=3)]
        severity = float(abs(window.max() - window.min()) / max(float(daily.mean()), 1.0)) if not window.empty else 0.0
        label = "attack-suspected" if severity > 0.08 else "anomaly"
        events.append({"id": idx, "date": point.isoformat(), "severity": severity, "label": label})
    return events


def attack_details() -> dict[str, Any]:
    events = _attack_events()
    return {"count": len(events), "events": events}


def _damage_table() -> list[dict[str, Any]]:
    attacks = _attack_events()
    return [
        {
            "attack_id": item["id"],
            "date": item["date"],
            "damage": round(item["severity"] * 1250.0, 2),
            "critical_assets": int(3 + item["severity"] * 20),
        }
        for item in attacks
    ]


def infrastructure_damage() -> dict[str, Any]:
    table = _damage_table()
    return {"total_damage": float(sum(row["damage"] for row in table)), "rows": table}


def export_analyst_csv(scope: str = "hourly", limit: int = 100000) -> tuple[str, str]:
    if scope == "attacks":
        df = pd.DataFrame(_attack_events()).head(limit)
        return df.to_csv(index=False), f"attack_events_{limit}.csv"
    if scope == "damage":
        df = pd.DataFrame(_damage_table()).head(limit)
        return df.to_csv(index=False), f"damage_{limit}.csv"
    if scope == "daily":
        df = _daily().tail(limit).reset_index()
        df.columns = ["date", "amount"]
        return df.to_csv(index=False), f"daily_consumption_{limit}.csv"
    df = _hourly().tail(limit).reset_index()
    df.columns = ["timestamp", "amount"]
    return df.to_csv(index=False), f"hourly_consumption_{limit}.csv"


def structural_pelt(penalty: float = 12.0, model: str = "rbf") -> dict[str, Any]:
    daily = _daily()
    change_points = detect_change_points(daily, pen=penalty)
    return {"model": model, "penalty": penalty, "points": [point.isoformat() for point in change_points], "count": len(change_points)}


def regime_features(threshold: float = 0.15) -> dict[str, Any]:
    regime = build_regime_features(_daily())
    regime = regime.copy()
    regime["jump_flag"] = (regime["regime_mean_deviation"].abs() > threshold * max(_daily().mean(), 1.0)).astype(int)
    regime["drawdown_flag"] = (regime["drawdown_days"].fillna(0) > 3).astype(int)
    # Replace NaN with 0 before converting to dict to avoid JSON serialization errors
    regime_clean = regime[["jump_flag", "drawdown_flag"]].fillna(0)
    series_data = regime_clean.reset_index().to_dict(orient="records")
    # Ensure no NaN values remain
    for record in series_data:
        for key, value in record.items():
            if isinstance(value, float) and np.isnan(value):
                record[key] = 0
    
    return {"threshold": threshold, "summary": regime_clean.sum().to_dict(), "series": series_data}


def causal_impact(attack_id: int | None = None, horizon_days: int = 7) -> dict[str, Any]:
    daily = _daily().sort_index()
    attacks = _attack_events()
    chosen = next((item for item in attacks if item["id"] == attack_id), attacks[0] if attacks else None)
    if chosen is None:
        return {"impact": 0.0, "counterfactual": [], "observed": []}
    point = pd.Timestamp(chosen["date"])
    window = daily.loc[point - pd.Timedelta(days=14) : point + pd.Timedelta(days=horizon_days)]
    observed = _points(window)
    counterfactual_series = window.copy()
    pre = daily.loc[: point - pd.Timedelta(days=1)].tail(14)
    baseline = float(pre.mean()) if not pre.empty else float(daily.mean())
    counterfactual_series.loc[point:] = baseline
    impact = float(window.loc[point:].sum() - counterfactual_series.loc[point:].sum())
    return {"attack_id": chosen["id"], "impact": impact, "observed": observed, "counterfactual": _points(counterfactual_series)}


def multi_horizon_forecast(horizon_days: int = 7) -> dict[str, Any]:
    daily = _daily()
    forecast = _forecast_linear(daily, horizon_days, "D")
    bands = _conformal_band(forecast, daily, quantile=0.8)
    return {"horizon_days": horizon_days, "point": _points(forecast), "intervals": {"80": bands}}


def model_feature_importance() -> dict[str, Any]:
    raw = _load_raw()
    columns = list(build_hourly_model_matrix(raw).columns)
    model = model_manager.load("final_xgb_model")
    values: dict[str, float]
    if hasattr(model, "feature_importances_"):
        values = {column: float(value) for column, value in zip(columns, np.asarray(model.feature_importances_, dtype=float))}
    elif hasattr(model, "get_booster"):
        booster = model.get_booster()
        score_map = booster.get_score(importance_type="gain")
        values = {columns[int(key[1:])]: float(value) for key, value in score_map.items() if key.startswith("f") and key[1:].isdigit() and int(key[1:]) < len(columns)}
    else:
        values = {}
    ranked = sorted(values.items(), key=lambda item: item[1], reverse=True)
    return {"model": "final_xgb_model", "series": [{"feature": feature, "importance": importance} for feature, importance in ranked[:20]]}


def baseline_weekly_publication() -> dict[str, Any]:
    weekly = _daily().resample("W-MON").sum().dropna()
    forecast = _forecast_linear(weekly, 12, "W-MON")
    return {"series": _points(forecast), "meta": {"intervals": False}}


def planner_dashboard() -> dict[str, Any]:
    hourly = _hourly()
    daily = _daily()
    return {
        "kpi": {
            "current_load": float(hourly.tail(1).iloc[0]),
            "peak_24h": float(hourly.tail(24).max()),
            "hourly_points": int(len(hourly)),
            "daily_points": int(len(daily)),
        },
        "monitoring": {
            "delay_hours": [12, 24],
            "alerts": [
                {"channel": "email", "level": "info", "message": "All systems nominal"},
                {"channel": "telegram", "level": "warning", "message": "Forecast variance rising"},
            ],
        },
    }


def planner_current_state() -> dict[str, Any]:
    hourly = _hourly()
    latest = hourly.tail(24)
    return {
        "delay_hours": [12, 24],
        "series": _points(latest),
        "metrics": {"min": float(latest.min()), "max": float(latest.max()), "mean": float(latest.mean())},
    }


def planner_hourly_forecast(horizon_hours: int = 24) -> dict[str, Any]:
    hourly = _hourly()
    forecast = _forecast_linear(hourly, horizon_hours, "H")
    bands = _conformal_band(forecast, hourly, quantile=0.8)
    return {"horizon_hours": horizon_hours, "point": _points(forecast), "intervals": {"80": bands, "90": bands, "95": bands}}


def scenario_list() -> list[dict[str, Any]]:
    return [asdict(item) for item in _SCENARIOS]


def scenario_create(name: str, attacks: int, temperature: float, import_export: float) -> dict[str, Any]:
    record = ScenarioRecord(id=len(_SCENARIOS) + 1, name=name, attacks=attacks, temperature=temperature, import_export=import_export, created_at=datetime.now(timezone.utc).isoformat())
    _SCENARIOS.append(record)
    return asdict(record)


def scenario_compare() -> dict[str, Any]:
    scenarios = scenario_list()
    return {"count": len(scenarios), "scenarios": scenarios}


def planner_reports(period: str = "weekly", export_format: str = "pdf") -> tuple[bytes, str, str]:
    series = _daily().resample("W-MON").sum().dropna() if period == "weekly" else _daily().resample("M").sum().dropna()
    if export_format == "csv":
        df = series.reset_index()
        df.columns = ["date", "amount"]
        return df.to_csv(index=False).encode("utf-8"), "text/csv", f"{period}_report.csv"
    pdf = _render_report_pdf(f"Planner {period.title()} Report", series)
    return pdf, "application/pdf", f"{period}_report.pdf"
