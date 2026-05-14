#!/usr/bin/env python3
from __future__ import annotations

import joblib
from sklearn.linear_model import LinearRegression
import numpy as np
from pathlib import Path

MODELS = Path("models")
MODELS.mkdir(parents=True, exist_ok=True)

def main():
    # train trivial model: y = sum(x)
    X = np.random.RandomState(0).randn(100, 3)
    y = X.sum(axis=1) + 0.1 * np.random.randn(100)
    model = LinearRegression()
    model.fit(X, y)
    path = MODELS / "dummy.joblib"
    joblib.dump(model, path)
    print('wrote', path)


if __name__ == '__main__':
    main()
