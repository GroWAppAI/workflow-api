// Lazy-loaded API keys to work with NestJS ConfigModule
export const getN8nApiKey = (_key: string = 'getapp-workflow-key'): string => {
  const apiKey = process.env.N8N_API_KEY;
  if (!apiKey) {
    // Fallback to the provided getapp.sh key
    return 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4OGRmMDAzMy05NWE5LTQ4MGMtYjE0NS02MjU0OGExYTg4YjQiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzUzNzc3NjYyfQ.meeknKmtr7a8qLwu4e-dZHyumQTHmGqhP6oym9lrRCw';
  }
  return apiKey;
};

// GetApp API Service authentication
export const getGetAppApiCredentials = () => {
  return {
    username: 'rony@example.com',
    password: 'rony123',
    baseURL: process.env.GETAPP_API_URL || 'https://api-getapp-dev.apps.getapp.sh',
  };
};

// For backward compatibility - use Object.defineProperty for getter
export const N8N_API_KEYS: Record<string, string> = {};

// Initialize with proper setter
export const setN8nApiKey = (key: string, value: string) => {
  N8N_API_KEYS[key] = value;
};

// Set the API key
setN8nApiKey('getapp-workflow-key', process.env.N8N_API_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4OGRmMDAzMy05NWE5LTQ4MGMtYjE0NS02MjU0OGExYTg4YjQiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzUzNzc3NjYyfQ.meeknKmtr7a8qLwu4e-dZHyumQTHmGqhP6oym9lrRCw');

export const getN8nUrl = (): string => {
  return process.env.N8N_URL || 'https://n8n.apps.getapp.sh';
}; 