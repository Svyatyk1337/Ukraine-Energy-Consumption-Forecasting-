from fastapi import APIRouter, Depends
from typing import List, Dict, Any
from ...dependencies import get_current_user_optional
from datetime import datetime, timedelta

router = APIRouter(prefix="/v1/forecast", tags=["forecast"])


@router.get("/hourly")
async def get_hourly_forecast(user: Dict[str, Any] = Depends(get_current_user_optional)):
    """Get hourly energy consumption forecast with confidence intervals."""
    # Mock forecast data - scaled to the same order of magnitude as the UKRENERGO input data.
    now = datetime.now()
    hourly_data = []
    
    for i in range(24):
        hour = now.replace(hour=i, minute=0, second=0, microsecond=0)
        # Base consumption with daily pattern around 18k-22k.
        base = 18800
        if 0 <= i <= 5:
            base -= (5 - i) * 220
        elif 6 <= i <= 10:
            base += (i - 6) * 410
        elif 11 <= i <= 16:
            base += 2000 + (i - 11) * 140
        elif 17 <= i <= 20:
            base += 2900 - (i - 17) * 120
        else:
            base -= (i - 20) * 260

        # Add small variation so neighboring hours are not identical.
        val = int(base + (i % 4) * 85)
        lo = int(val * 0.965)  # 95% CI lower
        hi = int(val * 1.035)  # 95% CI upper
        
        hourly_data.append({
            "hour": f"{i:02d}",
            "value": val,
            "lower_ci_80": int(val * 0.98),
            "upper_ci_80": int(val * 1.02),
            "lower_ci_90": int(val * 0.97),
            "upper_ci_90": int(val * 1.03),
            "lower_ci_95": lo,
            "upper_ci_95": hi,
        })
    
    return {
        "timestamp": now.isoformat(),
        "model": "xgboost_hourly",
        "horizon_hours": 24,
        "data": hourly_data
    }


@router.get("/weekly")
async def get_weekly_forecast(user: Dict[str, Any] = Depends(get_current_user_optional)):
    """Get weekly energy consumption forecast with confidence intervals."""
    now = datetime.now()
    weekly_data = []
    
    base_values = [452000, 439500, 447800, 455200, 443900, 421300, 414800]
    day_names = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"]
    
    for i in range(7):
        date = now + timedelta(days=i)
        val = base_values[i]
        lo = int(val * 0.97)
        hi = int(val * 1.03)
        lo80 = int(val * 0.99)
        hi80 = int(val * 1.01)
        lo90 = int(val * 0.985)
        hi90 = int(val * 1.015)
        
        # Delta from previous day (%)
        if i == 0:
            delta = 0
        else:
            delta = round((base_values[i] - base_values[i-1]) / base_values[i-1] * 100, 1)
        
        weekly_data.append({
            "day": day_names[i],
            "date": date.strftime("%d.%m"),
            "value": val,
            "lower_ci_80": lo80,
            "upper_ci_80": hi80,
            "lower_ci_90": lo90,
            "upper_ci_90": hi90,
            "lower_ci_95": lo,
            "upper_ci_95": hi,
            "delta_percent": delta,
        })
    
    return {
        "timestamp": now.isoformat(),
        "model": "xgboost_daily",
        "horizon_days": 7,
        "data": weekly_data
    }
