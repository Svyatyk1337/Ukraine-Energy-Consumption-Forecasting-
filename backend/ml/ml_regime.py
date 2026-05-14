from __future__ import annotations

import pandas as pd
import numpy as np
import ruptures as rpt

WAR_START = pd.Timestamp("2022-02-24")
PELT_MODEL = "rbf"
PELT_PENALTY = 12.0
PELT_MIN_SIZE = 14
PELT_NEAR_CP_DECAY = 12.0


def detect_change_points(daily_series: pd.Series, pen: float = PELT_PENALTY, min_size: int = PELT_MIN_SIZE):
    clean = daily_series.dropna().sort_index()
    if len(clean) < max(2 * min_size, 30):
        return [WAR_START.normalize()]

    signal = clean.to_numpy().reshape(-1, 1)
    model = rpt.Pelt(model=PELT_MODEL, min_size=min_size).fit(signal)
    breakpoints = model.predict(pen=pen)

    change_points = []
    for breakpoint in breakpoints[:-1]:
        if 0 <= breakpoint < len(clean.index):
            change_points.append(clean.index[breakpoint].normalize())

    change_points.append(WAR_START.normalize())
    change_points = sorted({pd.Timestamp(cp).normalize() for cp in change_points if clean.index.min().normalize() <= pd.Timestamp(cp).normalize() <= clean.index.max().normalize()})
    return change_points


def build_drawdown_streaks(values: pd.Series) -> pd.Series:
    streaks = []
    current_streak = 0
    previous_value = np.nan

    for value in values:
        if pd.isna(value):
            streaks.append(np.nan)
            previous_value = value
            continue

        if pd.notna(previous_value) and value < previous_value:
            current_streak += 1
        else:
            current_streak = 0

        streaks.append(current_streak)
        previous_value = value

    return pd.Series(streaks, index=values.index)


def build_regime_features(daily_consumption: pd.Series, temperature_series: pd.Series | None = None, pen: float = PELT_PENALTY):
    daily = daily_consumption.sort_index().copy()
    historical = daily.shift(1)
    change_points = detect_change_points(daily, pen=pen)

    regime_ids = []
    days_since_last_cp = []
    current_regime = 0
    last_cp = daily.index.min().normalize()
    cp_iter = iter(change_points)
    next_cp = next(cp_iter, None)

    for day in daily.index:
        while next_cp is not None and day >= next_cp:
            current_regime += 1
            last_cp = next_cp
            next_cp = next(cp_iter, None)

        regime_ids.append(current_regime)
        days_since_last_cp.append((day - last_cp).days)

    regime_id = pd.Series(regime_ids, index=daily.index, dtype="int64")
    days_since_last_cp = pd.Series(days_since_last_cp, index=daily.index, dtype="float64")

    regime_mean_so_far = historical.groupby(regime_id).transform(lambda values: values.expanding(min_periods=1).mean())
    regime_start_value = historical.groupby(regime_id).transform("first")

    features = pd.DataFrame(index=daily.index)
    features["is_post_2022"] = (daily.index >= WAR_START).astype(int)
    features["days_since_2022"] = np.maximum((daily.index - WAR_START).days, 0)
    features["regime_id"] = regime_id
    features["days_since_last_cp"] = days_since_last_cp
    features["near_cp"] = np.exp(-features["days_since_last_cp"] / PELT_NEAR_CP_DECAY)
    features["regime_mean_deviation"] = historical - regime_mean_so_far
    features["cumulative_regime_effect"] = historical - regime_start_value
    features["jump_7d"] = historical.pct_change(7)
    features["jump_30d"] = historical.pct_change(30)
    features["drawdown_days"] = historical.groupby(regime_id).transform(build_drawdown_streaks)
    features["regime_id_encoded"] = regime_mean_so_far

    if temperature_series is not None:
        daily_temperature = temperature_series.sort_index().reindex(daily.index).ffill()
        features["war_temp"] = features["is_post_2022"] * daily_temperature
        features["days_since_2022_temp"] = features["days_since_2022"] * daily_temperature
    else:
        features["war_temp"] = 0.0
        features["days_since_2022_temp"] = 0.0

    return features


def align_regime_hourly(regime_daily: pd.DataFrame, hourly_index: pd.DatetimeIndex) -> pd.DataFrame:
    hourly = regime_daily.reindex(hourly_index.normalize()).ffill()
    hourly.index = hourly_index
    return hourly
