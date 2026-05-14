from __future__ import annotations

from dataclasses import dataclass
import sqlite3
from typing import Any

ROLES = ("public", "researcher", "analyst", "planner", "operator")

FEATURE_PERMISSIONS: dict[str, set[str]] = {
    "aggregated_trends": set(ROLES),
    "daily_consumption": {"researcher", "analyst", "planner", "operator"},
    "hourly_consumption": {"analyst", "planner", "operator"},
    "realtime_data": {"operator"},
    "attack_details": {"analyst", "planner", "operator"},
    "infrastructure_damage": {"analyst", "planner", "operator"},
    "import_export_data": {"researcher", "analyst", "planner", "operator"},
    "forecast_basic_weekly": set(ROLES),
    "forecast_hourly_24h": {"planner", "operator"},
    "forecast_multi_1d": {"analyst", "planner", "operator"},
    "forecast_multi_7d": {"analyst", "planner", "operator"},
    "forecast_multi_30d": {"planner", "operator"},
    "conformal_80": {"analyst", "planner", "operator"},
    "conformal_90_95": {"planner", "operator"},
    "forecast_realtime_6h": {"operator"},
    "charts_basic": set(ROLES),
    "feature_importance": {"researcher", "analyst", "planner", "operator"},
    "pelt_view_change_points": {"researcher", "analyst", "planner", "operator"},
    "pelt_tune": {"analyst", "operator"},
    "regime_features_viz": {"researcher", "analyst", "planner", "operator"},
    "causal_impact_view": {"analyst", "planner", "operator"},
    "causal_impact_run": {"analyst", "operator"},
    "decomposition": {"researcher", "analyst", "planner", "operator"},
    "scenario_view": {"researcher", "analyst", "planner", "operator"},
    "scenario_create": {"planner", "operator"},
    "scenario_attack_compare": {"planner", "operator"},
    "stress_test": {"operator"},
    "export_png": set(ROLES),
    "export_csv": {"researcher", "analyst", "planner", "operator"},
    "export_raw_hourly": {"operator"},
    "api_access": {"analyst", "planner", "operator"},
    "webhooks_alerts": {"planner", "operator"},
    "logs_own": {"researcher", "analyst", "planner", "operator"},
    "logs_all_users": {"operator"},
    "user_management": {"operator"},
    "model_retraining": {"operator"},
}


@dataclass(frozen=True)
class DataLimits:
    delay_hours_min: int
    delay_hours_max: int
    granularity: str
    smoothing: str
    rounding: str
    max_query_period: str
    max_requests_per_hour: int | None
    max_export_rows: int | None


ROLE_DATA_LIMITS: dict[str, DataLimits] = {
    "public": DataLimits(720, 720, "weekly", "moving_avg_7d", "100MW", "1y", 10, 100),
    "researcher": DataLimits(168, 168, "daily", "none", "10MW", "3y", 50, 10_000),
    "analyst": DataLimits(24, 48, "hourly", "none", "1MW", "5y", 200, 100_000),
    "planner": DataLimits(12, 24, "hourly", "none", "exact", "full", 500, None),
    "operator": DataLimits(0, 6, "minute", "none", "exact", "full", None, None),
}


ROLE_SECURITY: dict[str, dict[str, Any]] = {
    "public": {
        "auth": "anonymous",
        "watermark": "none",
        "logging": "basic",
        "session_hours": 0.5,
        "auto_logout": True,
        "https_required": True,
        "encryption_transit": "tls1.2+",
        "encryption_rest": False,
    },
    "researcher": {
        "auth": "password",
        "watermark": "name",
        "logging": "full_actions",
        "session_hours": 4,
        "auto_logout": True,
        "https_required": True,
        "encryption_transit": "tls1.2+",
        "encryption_rest": False,
    },
    "analyst": {
        "auth": "password_email",
        "watermark": "name_time",
        "logging": "full_actions_queries",
        "session_hours": 8,
        "auto_logout": True,
        "https_required": True,
        "encryption_transit": "tls1.3",
        "encryption_rest": True,
    },
    "planner": {
        "auth": "password_2fa",
        "watermark": "name_time",
        "logging": "full_audit",
        "session_hours": 12,
        "auto_logout": True,
        "https_required": True,
        "encryption_transit": "tls1.3",
        "encryption_rest": True,
    },
    "operator": {
        "auth": "password_2fa_ip_whitelist",
        "watermark": "name_time_session",
        "logging": "full_audit_screenshots",
        "session_hours": 24,
        "auto_logout": True,
        "https_required": True,
        "encryption_transit": "tls1.3_mtls",
        "encryption_rest": True,
    },
}


class PolicyService:
    def normalize_role(self, role: str | None) -> str:
        role_key = (role or "public").lower()
        if role_key not in ROLE_DATA_LIMITS:
            return "public"
        return role_key

    def _ensure_default_permissions(self, connection: sqlite3.Connection) -> None:
        cursor = connection.execute("SELECT COUNT(*) AS cnt FROM role_feature_permission")
        count = int(cursor.fetchone()["cnt"])
        if count > 0:
            return

        for feature, roles in FEATURE_PERMISSIONS.items():
            for role in roles:
                connection.execute(
                    "INSERT OR IGNORE INTO role_feature_permission (role, feature) VALUES (?, ?)",
                    (role, feature),
                )
        connection.commit()

    def _ensure_default_data_limits(self, connection: sqlite3.Connection) -> None:
        cursor = connection.execute("SELECT COUNT(*) AS cnt FROM role_data_limits")
        count = int(cursor.fetchone()["cnt"])
        if count > 0:
            return

        for role, limits in ROLE_DATA_LIMITS.items():
            connection.execute(
                "INSERT OR IGNORE INTO role_data_limits (role, delay_hours_min, delay_hours_max, granularity, smoothing, rounding, max_query_period, max_requests_per_hour, max_export_rows) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    role,
                    limits.delay_hours_min,
                    limits.delay_hours_max,
                    limits.granularity,
                    limits.smoothing,
                    limits.rounding,
                    limits.max_query_period,
                    limits.max_requests_per_hour,
                    limits.max_export_rows,
                ),
            )
        connection.commit()

    def _get_data_limits_from_db(self, connection: sqlite3.Connection, role_key: str) -> DataLimits | None:
        cursor = connection.execute(
            "SELECT delay_hours_min, delay_hours_max, granularity, smoothing, rounding, max_query_period, max_requests_per_hour, max_export_rows FROM role_data_limits WHERE role = ? LIMIT 1",
            (role_key,),
        )
        row = cursor.fetchone()
        if row is None:
            return None
        return DataLimits(
            delay_hours_min=int(row["delay_hours_min"]),
            delay_hours_max=int(row["delay_hours_max"]),
            granularity=row["granularity"],
            smoothing=row["smoothing"],
            rounding=row["rounding"],
            max_query_period=row["max_query_period"],
            max_requests_per_hour=row["max_requests_per_hour"],
            max_export_rows=row["max_export_rows"],
        )

    def is_allowed(
        self,
        role: str | None,
        feature: str,
        connection: sqlite3.Connection | None = None,
    ) -> bool:
        role_key = self.normalize_role(role)
        if connection is not None:
            self._ensure_default_permissions(connection)
            cursor = connection.execute(
                "SELECT 1 FROM role_feature_permission WHERE role = ? AND feature = ? LIMIT 1",
                (role_key, feature),
            )
            return cursor.fetchone() is not None

        allowed_roles = FEATURE_PERMISSIONS.get(feature, set())
        return role_key in allowed_roles

    def apply_policy(
        self,
        role: str | None,
        requested: dict[str, Any] | None = None,
        connection: sqlite3.Connection | None = None,
    ) -> dict[str, Any]:
        role_key = self.normalize_role(role)
        limits = ROLE_DATA_LIMITS[role_key]
        if connection is not None:
            self._ensure_default_data_limits(connection)
            db_limits = self._get_data_limits_from_db(connection, role_key)
            if db_limits is not None:
                limits = db_limits
        security = ROLE_SECURITY[role_key]
        requested = requested or {}
        requested_feature = requested.get("feature")

        result = {
            "role": role_key,
            "data_limits": {
                "delay_hours": {"min": limits.delay_hours_min, "max": limits.delay_hours_max},
                "granularity": limits.granularity,
                "smoothing": limits.smoothing,
                "rounding": limits.rounding,
                "max_query_period": limits.max_query_period,
                "max_requests_per_hour": limits.max_requests_per_hour,
                "max_export_rows": limits.max_export_rows,
            },
            "security": security,
        }
        if requested_feature:
            result["feature"] = requested_feature
            result["allowed"] = self.is_allowed(role_key, requested_feature, connection=connection)
        return result


policy_service = PolicyService()
