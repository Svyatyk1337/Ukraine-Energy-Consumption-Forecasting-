from fastapi import APIRouter, Depends
from typing import List, Dict, Any
from ...dependencies import get_current_user_optional
from datetime import datetime, timedelta

router = APIRouter(prefix="/v1/forecast", tags=["forecast"])


@router.get("/hourly")
async def get_hourly_forecast(user: Dict[str, Any] = Depends(get_current_user_optional)):
    """Get hourly energy consumption forecast with confidence intervals."""
    # Mock forecast data - in production this would come from the ML model
    now = datetime.now()
    hourly_data = []
    
    for i in range(24):
        hour = now.replace(hour=i, minute=0, second=0, microsecond=0)
        # Base consumption with daily pattern
        base = 300 + 100 * ((i - 6) / 12 if 6 <= i <= 18 else -(i - 6) / 12)
        base = max(250, min(500, base))
        
        # Add some variation
        val = int(base + (i % 3) * 20)
        lo = int(val * 0.92)  # 95% CI lower
        hi = int(val * 1.08)  # 95% CI upper
        
        hourly_data.append({
            "hour": f"{i:02d}",
            "value": val,
            "lower_ci_80": int(val * 0.94),
            "upper_ci_80": int(val * 1.06),
            "lower_ci_90": int(val * 0.93),
            "upper_ci_90": int(val * 1.07),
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
    
    base_values = [412, 398, 425, 440, 419, 380, 365]
    day_names = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"]
    
    for i in range(7):
        date = now + timedelta(days=i)
        val = base_values[i]
        lo = int(val * 0.95)
        hi = int(val * 1.05)
        
        # Delta from previous day (%)
        if i == 0:
            delta = 0
        else:
            delta = round((base_values[i] - base_values[i-1]) / base_values[i-1] * 100, 1)
        
        weekly_data.append({
            "day": day_names[i],
            "date": date.strftime("%d.%m"),
            "value": val,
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
