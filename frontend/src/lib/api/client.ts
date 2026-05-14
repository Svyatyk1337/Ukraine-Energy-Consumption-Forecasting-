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
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);

    const response = await fetch(`${API_BASE}/v1/auth/token`, {
      method: 'POST',
      body: formData,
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
}

export const apiClient = new ApiClient();
