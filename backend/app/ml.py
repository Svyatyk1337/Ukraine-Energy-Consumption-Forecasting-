from __future__ import annotations

import base64
from pathlib import Path
import joblib
from typing import Any

MODELS_DIR = Path("models")
MODELS_DIR.mkdir(parents=True, exist_ok=True)


class ModelManager:
    def __init__(self, models_dir: Path = MODELS_DIR):
        self.models_dir = models_dir

    def list_models(self) -> list[str]:
        return [p.stem for p in self.models_dir.glob("*.joblib")]

    def save_from_base64(self, name: str, b64: str) -> Path:
        data = base64.b64decode(b64)
        path = self.models_dir / f"{name}.joblib"
        with open(path, "wb") as fh:
            fh.write(data)
        # validate load
        joblib.load(path)
        return path

    def load(self, name: str) -> Any:
        path = self.models_dir / f"{name}.joblib"
        if not path.exists():
            raise FileNotFoundError(name)
        return joblib.load(path)

    def predict(self, name: str, X: list[list[float]]) -> list[Any]:
        model = self.load(name)
        # assume sklearn-like API
        preds = model.predict(X)
        # convert to python types
        return [float(p) for p in preds]


model_manager = ModelManager()
