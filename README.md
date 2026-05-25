# Energy Forecasting

This is an educational and practical project for forecasting electricity consumption. It includes:

- a FastAPI backend with a REST API, authentication, and user roles;
- a React + Vite frontend for dashboards and forecast views;
- a Jupyter notebook for feature engineering, model training, and experiments;
- prepared datasets and saved model artifacts.

## What Is Inside

- `backend/` - API, access logic, users, policies, and ML endpoints;
- `frontend/` - web app for forecasts and analytics;
- `notebooks/` - data exploration and model training;
- `data/` - input CSV files;
- `models/` - saved models and metadata.

## How to Run

The recommended order is below. Start the backend first, then the frontend.

### 1. Prepare the Python environment

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Start the backend

From the repository root:

```bash
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

After startup, the API will be available at `http://127.0.0.1:8000`, and the health check will be available at `http://127.0.0.1:8000/health`.

### 3. Start the frontend

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

After that, the web UI will be available at the address shown by Vite, usually `http://localhost:5173`.

## How to Use It

1. Open the frontend in your browser.
2. Make sure the backend is running on port `8000`.
3. Sign in or open the public dashboard.
4. Browse forecasts, uncertainty intervals, role-based data, and analytics.

## Notebook

`notebooks/main.ipynb` is used for experiments and retraining.

## Technologies

- FastAPI - for the backend API;
- React + Vite - for the frontend;
- XGBoost - for forecasting;
- ruptures - for change-point detection;
- bootstrap / conformal methods - for prediction intervals;
- pandas, NumPy, scikit-learn - for data processing and features.

## In Short

This project shows the full pipeline for energy data work: from loading CSV files and building features to running a web app with forecasts.