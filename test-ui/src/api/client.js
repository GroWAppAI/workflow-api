import axios from 'axios';

// Use relative URL to work with React dev server proxy
// The proxy in package.json will forward /api/* to http://localhost:3000
const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? (process.env.REACT_APP_API_URL || 'http://localhost:3000')
  : ''; // Empty string for development - uses proxy

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/workflow`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for authentication
apiClient.interceptors.request.use(
  (config) => {
    // Add any authentication headers here if needed
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    return Promise.reject(error);
  }
);

export const api = {
  // Health & Status
  getHealth: () => apiClient.get('/health'),
  getExecutionStatus: (executionId) => apiClient.get(`/status/${executionId}`),

  // Workflow Management
  previewWorkflow: (data) => apiClient.post('/preview', data),
  createWorkflow: (data) => apiClient.post('/create', data),
  createN8nWorkflow: (data) => apiClient.post('/create-n8n', data),
  activateWorkflow: (data) => apiClient.post('/activate', data),
  archiveWorkflow: (mapId) => apiClient.post(`/archive/${mapId}`),
  listWorkflows: (params) => apiClient.get('/list', { params }),
  viewWorkflow: (workflowId) => apiClient.get(`/view/${workflowId}`),
  analyzeWorkflow: (workflowId) => apiClient.get(`/analyze/${workflowId}`),

  // Execution
  runWorkflow: (data) => apiClient.post('/run', data),
  cancelExecution: (execId) => apiClient.post(`/cancel/${execId}`),
  listExecutions: (mapId) => apiClient.get(`/executions/${mapId}`),

  // Approval Flow
  createApprovalRequest: (data) => apiClient.post('/approval/request', data),
  submitApprovalDecision: (data) => apiClient.post('/approval/decision', data),
  listPendingApprovals: (mapId) => apiClient.get(`/approval/pending/${mapId}`),

  // Advanced Features
  getEmbedUrl: (workflowId) => apiClient.get(`/embed/${workflowId}`),
  executionCallback: (data) => apiClient.post('/execution-callback', data),
  deployToAgent: (data) => apiClient.post('/agent/deploy', data),
  diffWorkflows: (data) => apiClient.post('/diff', data),
  upgradeWorkflow: (data) => apiClient.post('/upgrade', data),
  rollbackWorkflow: (mapId) => apiClient.post(`/rollback/${mapId}`),

  // Project Policy System - Now using apiClient consistently
  initializeProject: (data) => apiClient.post('/projects/initialize', data),
  getProjectWorkflows: (projectId) => apiClient.get(`/projects/${projectId}/workflows`),
  getProjectStats: (projectId) => apiClient.get(`/projects/${projectId}/stats`),
  getProjectPolicy: (projectType) => apiClient.get(`/projects/policies/${projectType}`),
  getRoleTemplates: () => apiClient.get('/projects/templates/roles'),
  
  // Demo endpoints - Now using apiClient consistently
  createDemoWebApp: () => apiClient.post('/projects/demo/web-app'),
  createDemoMicroservice: () => apiClient.post('/projects/demo/microservice'),

  // Policy Management CRUD - Now using apiClient consistently
  listPolicies: () => apiClient.get('/projects/policies'),
  getPolicyById: (id) => apiClient.get(`/projects/policies/${id}`),
  createPolicy: (policyData) => apiClient.post('/projects/policies', policyData),
  updatePolicy: (id, policyData) => apiClient.put(`/projects/policies/${id}`, policyData),
  deletePolicy: (id) => apiClient.delete(`/projects/policies/${id}`),
};

export default apiClient; 