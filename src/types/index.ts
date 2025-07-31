export interface ApiResponse<T = any> {
  data: T | null;
  message?: string;
  status: number;
}

export interface AuthToken {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  roles: string[];
  permissions: string[];
}

export interface Config {
  baseUrl: string;
  keycloakUrl: string;
  keycloakRealm: string;
  keycloakClientId: string;
  token?: string;
  outputFormat: 'json' | 'table' | 'csv';
}

export interface CommandOptions {
  token?: string;
  output?: 'json' | 'table' | 'csv';
  verbose?: boolean;
  quiet?: boolean;
}

export interface HttpOptions {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  data?: any;
  headers?: Record<string, string>;
  timeout?: number;
} 