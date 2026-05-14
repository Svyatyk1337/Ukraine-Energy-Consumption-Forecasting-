from __future__ import annotations

import base64
import __main__
from pathlib import Path
import joblib
from typing import Any

import numpy as np

MODELS_DIR = Path("models")
MODELS_DIR.mkdir(parents=True, exist_ok=True)


class XGBBoosterRegressor:
    def __init__(self, *args, **kwargs):
        self.params = kwargs.get("params", {})
        self.num_boost_round = kwargs.get("num_boost_round", 0)
        self.booster_ = kwargs.get("booster_")

    def predict(self, X):
        if self.booster_ is None:
            raise ValueError("booster_ is not initialized")

        import xgboost as xgb

        matrix = X if isinstance(X, xgb.DMatrix) else xgb.DMatrix(np.asarray(X))
        return self.booster_.predict(matrix)


__main__.XGBBoosterRegressor = XGBBoosterRegressor


class ModelManager:
    def __init__(self, models_dir: Path = MODELS_DIR):
        self.models_dir = models_dir

    def list_models(self) -> list[str]:
        model_paths = []
        for pattern in ("*model*.json", "*model*.pkl", "*.joblib"):
            model_paths.extend(self.models_dir.glob(pattern))
        return sorted({p.stem for p in model_paths})

    def save_from_base64(self, name: str, b64: str) -> Path:
        data = base64.b64decode(b64)
        path = self.models_dir / f"{name}.joblib"
        with open(path, "wb") as fh:
            fh.write(data)
        # validate load
        joblib.load(path)
        return path

    def load(self, name: str) -> Any:
        candidates = [
            self.models_dir / f"{name}.joblib",
            self.models_dir / f"{name}.pkl",
            self.models_dir / f"{name}.json",
        ]
        path = next((candidate for candidate in candidates if candidate.exists()), None)
        if path is None:
            raise FileNotFoundError(name)
        if path.suffix == ".json":
            import xgboost as xgb

            booster = xgb.Booster()
            booster.load_model(str(path))
            return booster

        return joblib.load(path)

    def predict(self, name: str, X: list[list[float]]) -> list[Any]:
        model = self.load(name)
        # assume sklearn-like API
        if getattr(model, "__class__", None) is not None and model.__class__.__name__ == "Booster":
            import xgboost as xgb

            preds = model.predict(xgb.DMatrix(np.asarray(X)))
        else:
            preds = model.predict(X)
        if isinstance(preds, tuple):
            preds = preds[0]
        preds_array = np.asarray(preds)
        if preds_array.ndim > 1:
            preds_array = preds_array[:, 0]
        return [float(p) for p in preds_array]


model_manager = ModelManager()
