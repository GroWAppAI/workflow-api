import { config } from 'dotenv';

// Load test environment variables
config({ path: '.env.test' });

// Global test setup
beforeAll(async () => {
  // Set test environment
  process.env.NODE_ENV = 'test';
  
  // Set test database configuration with defaults
  process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/getapp_workflows_test';
  process.env.POSTGRES_HOST = process.env.POSTGRES_HOST || 'localhost';
  process.env.POSTGRES_PORT = process.env.POSTGRES_PORT || '5432';
  process.env.POSTGRES_USER = process.env.POSTGRES_USER || 'postgres';
  process.env.POSTGRES_PASSWORD = process.env.POSTGRES_PASSWORD || 'postgres';
  process.env.POSTGRES_DB = process.env.POSTGRES_DB || 'getapp_workflows_test';
  
  // Set required environment variables for tests
  process.env.N8N_URL = process.env.N8N_URL || 'http://localhost:5678';
  process.env.N8N_API_KEY = process.env.N8N_API_KEY || 'test-api-key';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';
  process.env.SESSION_SECRET = process.env.SESSION_SECRET || 'test-session-secret';
  
  console.log('Test environment initialized');
});

// Global test teardown
afterAll(async () => {
  console.log('Test environment cleaned up');
});

// Global test timeout
jest.setTimeout(30000);

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}; 