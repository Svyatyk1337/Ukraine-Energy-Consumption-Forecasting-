from __future__ import annotations

import json
from pathlib import Path

import pandas as pd
import numpy as np

from .ml_regime import build_regime_features

METADATA_PATH = Path("models/metadata.json")

def load_raw_data(path: str | None = None) -> pd.DataFrame:
    path = path or "data/filtered_spozhyvannya_no_zakachka_GAES.csv"
    return pd.read_csv(path)


def build_hourly_consumption(frame: pd.DataFrame) -> pd.Series:
    working = frame.copy()
    working["hour_start"] = working["time"].astype(str).str.split("-", n=1).str[0]
    working["timestamp"] = pd.to_datetime(
        working["date"].astype(str) + " " + working["hour_start"], errors="coerce"
    )
    working = working.dropna(subset=["timestamp"]).sort_values("timestamp")
    hourly = (
        working.groupby("timestamp", as_index=True)["amount"].sum().sort_index().asfreq("h")
    )
    return hourly.ffill()


def build_daily_consumption(frame: pd.DataFrame) -> pd.Series:
    return build_hourly_consumption(frame).resample("D").sum().ffill()


def normalize_series(series: pd.Series) -> pd.Series:
    mean_value = series.mean()
    std_value = series.std(ddof=0)
    if std_value == 0 or pd.isna(std_value):
        return series * 0
    return (series - mean_value) / std_value


def extract_statistical_features(series: pd.Series, window: int = 168) -> pd.DataFrame:
    features = pd.DataFrame(index=series.index)
    past = series.shift(1)
    rolling = past.rolling(window=window, min_periods=window)

    features[f"mean_{window}"] = rolling.mean()
    features[f"std_{window}"] = rolling.std()
    features[f"min_{window}"] = rolling.min()
    features[f"q25_{window}"] = rolling.quantile(0.25)
    features[f"median_{window}"] = rolling.median()
    features[f"q75_{window}"] = rolling.quantile(0.75)
    features[f"max_{window}"] = rolling.max()
    features[f"skew_{window}"] = rolling.skew()
    features[f"kurtosis_{window}"] = rolling.kurt()
    return features


def extract_time_domain_features(series: pd.Series) -> pd.DataFrame:
    features = pd.DataFrame(index=series.index)
    features["consumption"] = series
    features["hour"] = features.index.hour
    features["dayofweek"] = features.index.dayofweek
    features["month"] = features.index.month
    features["is_weekend"] = (features["dayofweek"] >= 5).astype(int)

    for lag in [1, 24, 168]:
        features[f"lag_{lag}"] = series.shift(lag)

    features["diff_1"] = series.diff(1)
    features["diff_24"] = series.diff(24)
    features["pct_change_24"] = series.pct_change(24)

    for window in [24, 168]:
        past = series.shift(1).rolling(window=window, min_periods=window)
        features[f"rolling_mean_{window}"] = past.mean()
        features[f"rolling_std_{window}"] = past.std()
        features[f"rolling_min_{window}"] = past.min()
        features[f"rolling_max_{window}"] = past.max()

    return features


def extract_frequency_features(series: pd.Series, window: int = 168) -> pd.DataFrame:
    def stats(values: np.ndarray) -> dict:
        centered = values - values.mean()
        if np.allclose(centered, 0):
            return {"dominant_frequency": np.nan, "dominant_period_hours": np.nan, "spectral_entropy": np.nan}

        fft_values = np.fft.rfft(centered)
        frequencies = np.fft.rfftfreq(len(centered), d=1.0)
        amplitudes = np.abs(fft_values)

        if len(amplitudes) > 1:
            dominant_idx = np.argmax(amplitudes[1:]) + 1
            dominant_frequency = frequencies[dominant_idx]
            dominant_period_hours = (1 / dominant_frequency) if dominant_frequency > 0 else np.nan
        else:
            dominant_frequency = np.nan
            dominant_period_hours = np.nan

        power = amplitudes ** 2
        power = power[1:] if len(power) > 1 else power
        power = power / power.sum() if power.sum() else power
        spectral_entropy = float(-(power * np.log2(power + 1e-12)).sum()) if len(power) else np.nan

        return {"dominant_frequency": float(dominant_frequency) if pd.notna(dominant_frequency) else np.nan, "dominant_period_hours": float(dominant_period_hours) if pd.notna(dominant_period_hours) else np.nan, "spectral_entropy": spectral_entropy}

    features = pd.DataFrame(index=series.index)
    features["dominant_frequency"] = np.nan
    features["dominant_period_hours"] = np.nan
    features["spectral_entropy"] = np.nan

    for end in range(window, len(series) + 1):
        values = series.iloc[end - window : end].to_numpy()
        result = stats(values)
        features.iloc[end - 1] = [result["dominant_frequency"], result["dominant_period_hours"], result["spectral_entropy"]]

    return features


def extract_decomposition_features(series: pd.Series) -> pd.DataFrame:
    features = pd.DataFrame(index=series.index)
    past = series.shift(1)
    trend_24 = past.rolling(window=24, min_periods=24).mean()
    seasonal_24 = series.shift(24)
    residual_24 = past - trend_24 - seasonal_24
    features["trend_24"] = trend_24
    features["seasonal_24"] = seasonal_24
    features["residual_24"] = residual_24
    return features


def build_hourly_features(data: pd.DataFrame) -> pd.DataFrame:
    hourly_consumption = build_hourly_consumption(data)
    consumption_zscore = normalize_series(hourly_consumption)
    statistical_features = extract_statistical_features(hourly_consumption)
    time_domain_features = extract_time_domain_features(hourly_consumption)
    frequency_features = extract_frequency_features(hourly_consumption)
    decomposition_features = extract_decomposition_features(hourly_consumption)
    regime_features_daily = build_regime_features(hourly_consumption.resample("D").sum())
    regime_features_hourly = regime_features_daily.reindex(hourly_consumption.index.normalize()).ffill()
    regime_features_hourly.index = hourly_consumption.index

    hourly_features = (
        time_domain_features.join(statistical_features)
        .join(frequency_features)
        .join(decomposition_features)
        .join(regime_features_hourly)
    )
    hourly_features["consumption_zscore"] = consumption_zscore
    hourly_features = hourly_features.dropna().copy()
    return hourly_features


def get_hourly_model_feature_columns(metadata_path: Path = METADATA_PATH) -> list[str]:
    if metadata_path.exists():
        metadata = json.loads(metadata_path.read_text())
        columns = metadata.get("hourly_feature_cols", [])
        if columns:
            return columns

    return [
        "hour",
        "dayofweek",
        "month",
        "is_weekend",
        "lag_1",
        "lag_24",
        "lag_168",
        "diff_1",
        "diff_24",
        "pct_change_24",
        "rolling_mean_24",
        "rolling_std_24",
        "rolling_min_24",
        "rolling_max_24",
        "rolling_mean_168",
        "rolling_std_168",
        "rolling_min_168",
        "rolling_max_168",
        "mean_168",
        "std_168",
        "min_168",
        "q25_168",
        "median_168",
        "q75_168",
        "max_168",
        "skew_168",
        "kurtosis_168",
        "dominant_frequency",
        "dominant_period_hours",
        "spectral_entropy",
        "trend_24",
        "seasonal_24",
        "residual_24",
        "consumption_zscore",
        "is_post_2022",
        "days_since_2022",
        "regime_id",
        "days_since_last_cp",
        "near_cp",
        "regime_mean_deviation",
        "cumulative_regime_effect",
        "jump_7d",
        "jump_30d",
        "drawdown_days",
        "regime_id_encoded",
        "war_temp",
        "days_since_2022_temp",
    ]


def build_hourly_model_matrix(data: pd.DataFrame) -> pd.DataFrame:
    hourly_features = build_hourly_features(data)
    columns = get_hourly_model_feature_columns()
    return hourly_features.reindex(columns=columns)


def extract_daily_features(series: pd.Series) -> pd.DataFrame:
    features = pd.DataFrame(index=series.index)
    features["dayofweek"] = features.index.dayofweek
    features["month"] = features.index.month
    features["is_weekend"] = (features["dayofweek"] >= 5).astype(int)

    for lag in [1, 7, 14, 28]:
        features[f"lag_{lag}"] = series.shift(lag)

    for window in [7, 14, 28]:
        past = series.shift(1).rolling(window=window, min_periods=window)
        features[f"rolling_mean_{window}"] = past.mean()
        features[f"rolling_std_{window}"] = past.std()
        features[f"rolling_min_{window}"] = past.min()
        features[f"rolling_max_{window}"] = past.max()

    return features


def get_daily_model_feature_columns(metadata_path: Path = METADATA_PATH) -> list[str]:
    if metadata_path.exists():
        metadata = json.loads(metadata_path.read_text())
        columns = metadata.get("daily_feature_cols", [])
        if columns:
            return columns

    return [
        "dayofweek",
        "month",
        "is_weekend",
        "lag_1",
        "lag_7",
        "lag_14",
        "lag_28",
        "rolling_mean_7",
        "rolling_std_7",
        "rolling_min_7",
        "rolling_max_7",
        "rolling_mean_14",
        "rolling_std_14",
        "rolling_min_14",
        "rolling_max_14",
        "rolling_mean_28",
        "rolling_std_28",
        "rolling_min_28",
        "rolling_max_28",
    ]


def build_daily_model_matrix(data: pd.DataFrame) -> pd.DataFrame:
    daily_consumption = build_daily_consumption(data)
    daily_features = extract_daily_features(daily_consumption)
    columns = get_daily_model_feature_columns()
    return daily_features.reindex(columns=columns)
