export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface UserProfile {
  username: string;
  role: string;
  email?: string;
}

export interface PredictRequest {
  instances: number[][];
}

export interface PredictResponse {
  predictions: number[];
}

export interface Model {
  name: string;
  type: string;
}
