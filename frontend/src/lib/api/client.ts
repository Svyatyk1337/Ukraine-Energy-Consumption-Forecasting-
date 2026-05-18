import type { TokenResponse, UserProfile, PredictResponse } from '../../types/index';

const API_BASE = 'http://127.0.0.1:8000';

export class ApiClient {
  private token: string | null = null;

  constructor() {
    this.token = localStorage.getItem('access_token');
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('access_token', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('access_token');
  }

  private getHeaders() {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  }

  async login(username: string, password: string): Promise<TokenResponse> {
    const response = await fetch(`${API_BASE}/v1/auth/token`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Login failed');
    }

    const data = await response.json();
    this.setToken(data.access_token);
    return data;
  }

  async getProfile(): Promise<UserProfile> {
    const response = await fetch(`${API_BASE}/v1/auth/me`, {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch profile');
    }

    return response.json();
  }

  async listModels(): Promise<string[]> {
    const response = await fetch(`${API_BASE}/v1/models/`, {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch models');
    }

    const data = await response.json();
    return data.models || [];
  }

  async predict(modelName: string, instances: number[][]): Promise<PredictResponse> {
    const response = await fetch(`${API_BASE}/v1/models/${modelName}/predict`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ instances }),
    });

    if (!response.ok) {
      throw new Error('Prediction failed');
    }

    return response.json();
  }

  async health(): Promise<{ status: string }> {
    const response = await fetch(`${API_BASE}/health`);
    if (!response.ok) {
      throw new Error('Health check failed');
    }
    return response.json();
  }

  // Public API
  async getPublicOverview(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/public/overview`);
    if (!response.ok) throw new Error('Failed to fetch public overview');
    return response.json();
  }

  async getPublicWeeklyTrends(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/public/weekly-trends`);
    if (!response.ok) throw new Error('Failed to fetch trends');
    return response.json();
  }

  async getPublicSeasonalPatterns(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/public/seasonal-patterns`);
    if (!response.ok) throw new Error('Failed to fetch patterns');
    return response.json();
  }

  async getPublicBaselineForecast(horizonWeeks: number = 12): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/public/forecast/baseline?horizon_weeks=${horizonWeeks}`);
    if (!response.ok) throw new Error('Failed to fetch forecast');
    return response.json();
  }

  // Analyst API
  async analystLogin(identifier: string, password: string): Promise<TokenResponse> {
    const response = await fetch(`${API_BASE}/v1/analyst/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Analyst login failed');
    }
    const data = await response.json();
    this.setToken(data.access_token);
    return data;
  }

  async getAnalystDashboard(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/dashboard`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch analyst dashboard');
    return response.json();
  }

  async exportAnalystCSV(): Promise<Blob> {
    const response = await fetch(`${API_BASE}/v1/analyst/export/csv`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to export CSV');
    return response.blob();
  }

  async analystPeltTune(penalty: number = 1.0, model: string = 'final_xgb_model'): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/analysis/pelt`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ penalty, model }),
    });
    if (!response.ok) throw new Error('Failed to tune PELT');
    return response.json();
  }

  // Analyst Data APIs
  async getAnalystHourlyData(delayHours: number = 24, limit: number = 10000): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/data/hourly?delay_hours=${delayHours}&limit=${limit}`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch hourly data');
    const json = await response.json();
    // Map backend response { series: [...] } to expected { data: [...] }
    return {
      data: (json.series || []).map((item: any) => ({
        timestamp: item.date,
        amount: item.value,
      })),
    };
  }

  async getAnalystAttacks(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/data/attacks`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch attacks');
    const json = await response.json();
    // Map backend response { events: [...] } to expected { attacks: [...] }
    return {
      attacks: (json.events || []).map((item: any) => ({
        id: item.event_id || item.id,
        timestamp: item.timestamp,
        severity: item.severity,
        label: item.label || 'Attack',
      })),
    };
  }

  async getAnalystInfrastructureDamage(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/data/infrastructure-damage`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch infrastructure damage');
    return response.json();
  }

  async getAnalystRegimeFeatures(threshold: number = 0.15): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/analysis/regime-features?threshold=${threshold}`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch regime features');
    return response.json();
  }

  async getAnalystCausalImpact(attackId: number | null = null, horizonDays: number = 7): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/analysis/causal-impact`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ attack_id: attackId, horizon_days: horizonDays }),
    });
    if (!response.ok) throw new Error('Failed to analyze causal impact');
    return response.json();
  }

  async getAnalystForecasts1d(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/forecast/1d`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch 1d forecast');
    const json = await response.json();
    // Map backend response { point: [...] } to expected { forecasts: [...] }
    return {
      forecasts: (json.point || []).map((item: any) => ({
        timestamp: item.date || item.timestamp,
        forecast: item.value || item.forecast,
      })),
    };
  }

  async getAnalystForecasts7d(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/forecast/7d`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch 7d forecast');
    const json = await response.json();
    // Map backend response { point: [...] } to expected { forecasts: [...] }
    return {
      forecasts: (json.point || []).map((item: any) => ({
        timestamp: item.date || item.timestamp,
        forecast: item.value || item.forecast,
      })),
    };
  }

  async getAnalystConformalForecasts(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/forecast/conformal-80`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch conformal forecast');
    return response.json();
  }

  async getAnalystFeatureImportance(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/analyst/analysis/feature-importance`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch feature importance');
    const json = await response.json();
    // Map backend response { series: [...] } to bar chart format
    return {
      top_features: (json.series || []).map((item: any) => ({
        name: item.feature || item.name,
        importance: item.importance || item.value,
        feature: item.feature || item.name,
      })),
    };
  }

  // Planner API
  async plannerLogin(username: string, password: string): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/planner/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Planner login failed');
    }
    return response.json();
  }

  async plannerVerify2FA(session_id: string, code: string): Promise<TokenResponse> {
    const response = await fetch(`${API_BASE}/v1/planner/auth/verify-2fa`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id, code }),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || '2FA verification failed');
    }
    const data = await response.json();
    this.setToken(data.access_token);
    return data;
  }

  async getPlannerDashboard(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/planner/dashboard`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch planner dashboard');
    return response.json();
  }

  async getPlannerMonitoring(): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/planner/monitoring/current-state`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch monitoring status');
    return response.json();
  }

  async getPlannerForecast24h(horizonHours: number = 24): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/planner/forecast/hourly?horizon_hours=${horizonHours}`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch forecast');
    return response.json();
  }

  async plannerScenario(name: string, attacks: any[], temperature: number, import_export: number): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/planner/scenarios`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ name, attacks, temperature, import_export }),
    });
    if (!response.ok) throw new Error('Failed to create scenario');
    return response.json();
  }

  async getPlannerReportWeekly(format: string = 'json'): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/planner/reports/weekly?export_format=${format}`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch weekly report');
    return format === 'pdf' ? response.blob() : response.json();
  }

  async getPlannerReportMonthly(format: string = 'json'): Promise<any> {
    const response = await fetch(`${API_BASE}/v1/planner/reports/monthly?export_format=${format}`, {
      headers: this.getHeaders(),
    });
    if (!response.ok) throw new Error('Failed to fetch monthly report');
    return format === 'pdf' ? response.blob() : response.json();
  }
}

export const apiClient = new ApiClient();
