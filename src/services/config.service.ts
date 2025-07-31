import Conf from 'conf';
import { Config } from '../types';

export class ConfigService {
  private conf: Conf<Config>;

  constructor() {
    this.conf = new Conf<Config>({
      schema: {
        baseUrl: {
          type: 'string',
          default: 'http://localhost:3000'
        },
        keycloakUrl: {
          type: 'string',
          default: 'https://keycloak.getapp.sh'
        },
        keycloakRealm: {
          type: 'string',
          default: 'getapp'
        },
        keycloakClientId: {
          type: 'string',
          default: 'api'
        },
        token: {
          type: 'string',
          default: undefined
        },
        outputFormat: {
          type: 'string',
          enum: ['json', 'table', 'csv'],
          default: 'table'
        }
      }
    });
  }

  get(key: keyof Config): any {
    return this.conf.get(key);
  }

  set(key: keyof Config, value: any): void {
    this.conf.set(key, value);
  }

  has(key: keyof Config): boolean {
    return this.conf.has(key);
  }

  delete(key: keyof Config): void {
    this.conf.delete(key);
  }

  clear(): void {
    this.conf.clear();
  }

  getBaseUrl(): string {
    return this.get('baseUrl');
  }

  getKeycloakUrl(): string {
    return this.get('keycloakUrl');
  }

  getKeycloakRealm(): string {
    return this.get('keycloakRealm');
  }

  getKeycloakClientId(): string {
    return this.get('keycloakClientId');
  }

  getToken(): string | undefined {
    return this.get('token');
  }

  setToken(token: string): void {
    this.set('token', token);
  }

  clearToken(): void {
    this.delete('token');
  }

  getOutputFormat(): 'json' | 'table' | 'csv' {
    return this.get('outputFormat');
  }

  setOutputFormat(format: 'json' | 'table' | 'csv'): void {
    this.set('outputFormat', format);
  }

  getAll(): Config {
    return {
      baseUrl: this.getBaseUrl(),
      keycloakUrl: this.getKeycloakUrl(),
      keycloakRealm: this.getKeycloakRealm(),
      keycloakClientId: this.getKeycloakClientId(),
      token: this.getToken(),
      outputFormat: this.getOutputFormat()
    };
  }

  setAll(config: Partial<Config>): void {
    Object.entries(config).forEach(([key, value]) => {
      if (value !== undefined) {
        this.set(key as keyof Config, value);
      }
    });
  }
} 