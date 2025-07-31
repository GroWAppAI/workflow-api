import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { ConfigService } from './config.service';
import { ApiResponse, HttpOptions } from '../types';

export class ApiService {
  private client: AxiosInstance;
  private configService: ConfigService;

  constructor(configService: ConfigService) {
    this.configService = configService;
    this.client = axios.create({
      baseURL: this.configService.getBaseUrl(),
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    // Add request interceptor to include auth token
    this.client.interceptors.request.use((config) => {
      const token = this.configService.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid
          this.configService.clearToken();
        }
        return Promise.reject(error);
      }
    );
  }

  async request<T = any>(options: HttpOptions): Promise<ApiResponse<T>> {
    try {
      const response: AxiosResponse<T> = await this.client.request({
        method: options.method,
        url: options.url,
        data: options.data,
        headers: options.headers,
        timeout: options.timeout
      });

      return {
        data: response.data,
        status: response.status,
        message: 'Success'
      };
    } catch (error: any) {
      if (error.response) {
        return {
          data: error.response.data,
          status: error.response.status,
          message: error.response.data?.message || 'Request failed'
        };
      } else if (error.request) {
        return {
          data: null,
          status: 0,
          message: 'Network error - no response received'
        };
      } else {
        return {
          data: null,
          status: 0,
          message: error.message || 'Unknown error'
        };
      }
    }
  }

  async get<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'GET',
      url: endpoint
    });
  }

  async post<T = any>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'POST',
      url: endpoint,
      data
    });
  }

  async put<T = any>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'PUT',
      url: endpoint,
      data
    });
  }

  async delete<T = any>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'DELETE',
      url: endpoint
    });
  }

  async patch<T = any>(endpoint: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<T>({
      method: 'PATCH',
      url: endpoint,
      data
    });
  }

  // Health check
  async healthCheck(): Promise<ApiResponse> {
    return this.get('/api/workflow/health');
  }

  // Authentication endpoints
  async login(username: string, password: string): Promise<ApiResponse> {
    return this.post('/api/auth/login', { username, password });
  }

  async logout(): Promise<ApiResponse> {
    return this.post('/api/auth/logout');
  }

  async validateToken(): Promise<ApiResponse> {
    return this.get('/api/auth/validate');
  }

  // Workflow endpoints
  async getWorkflows(): Promise<ApiResponse> {
    return this.get('/api/workflow');
  }

  async getWorkflow(id: string): Promise<ApiResponse> {
    return this.get(`/api/workflow/${id}`);
  }

  async createWorkflow(data: any): Promise<ApiResponse> {
    return this.post('/api/workflow', data);
  }

  async updateWorkflow(id: string, data: any): Promise<ApiResponse> {
    return this.put(`/api/workflow/${id}`, data);
  }

  async deleteWorkflow(id: string): Promise<ApiResponse> {
    return this.delete(`/api/workflow/${id}`);
  }

  async executeWorkflow(id: string): Promise<ApiResponse> {
    return this.post(`/api/workflow/${id}/execute`);
  }

  async getWorkflowStatus(id: string): Promise<ApiResponse> {
    return this.get(`/api/workflow/${id}/status`);
  }

  // Project endpoints
  async getProjects(): Promise<ApiResponse> {
    return this.get('/api/projects');
  }

  async getProject(id: string): Promise<ApiResponse> {
    return this.get(`/api/projects/${id}`);
  }

  async createProject(data: any): Promise<ApiResponse> {
    return this.post('/api/projects', data);
  }

  async updateProject(id: string, data: any): Promise<ApiResponse> {
    return this.put(`/api/projects/${id}`, data);
  }

  async deleteProject(id: string): Promise<ApiResponse> {
    return this.delete(`/api/projects/${id}`);
  }

  async getProjectWorkflows(id: string): Promise<ApiResponse> {
    return this.get(`/api/projects/${id}/workflows`);
  }

  async getProjectStatus(id: string): Promise<ApiResponse> {
    return this.get(`/api/projects/${id}/status`);
  }

  async getProjectStats(id: string): Promise<ApiResponse> {
    return this.get(`/api/projects/${id}/stats`);
  }

  async getProjectTypes(): Promise<ApiResponse> {
    return this.get('/api/projects/available/project-types');
  }

  async getProjectPreview(type: string): Promise<ApiResponse> {
    return this.get(`/api/projects/preview/${type}`);
  }

  // Policy endpoints
  async getPolicies(): Promise<ApiResponse> {
    return this.get('/api/workflow/projects/policies');
  }

  async getPolicy(id: string): Promise<ApiResponse> {
    return this.get(`/api/workflow/projects/policies/${id}`);
  }

  async createPolicy(data: any): Promise<ApiResponse> {
    return this.post('/api/workflow/projects/policies', data);
  }

  async updatePolicy(id: string, data: any): Promise<ApiResponse> {
    return this.put(`/api/workflow/projects/policies/${id}`, data);
  }

  async deletePolicy(id: string): Promise<ApiResponse> {
    return this.delete(`/api/workflow/projects/policies/${id}`);
  }

  async getPolicyTemplates(): Promise<ApiResponse> {
    return this.get('/api/workflow/projects/policies/templates');
  }

  // Role endpoints
  async getRoles(): Promise<ApiResponse> {
    return this.get('/api/admin/roles');
  }

  async getRole(id: string): Promise<ApiResponse> {
    return this.get(`/api/admin/roles/${id}`);
  }

  async createRole(data: any): Promise<ApiResponse> {
    return this.post('/api/admin/roles', data);
  }

  async updateRole(id: string, data: any): Promise<ApiResponse> {
    return this.put(`/api/admin/roles/${id}`, data);
  }

  async deleteRole(id: string): Promise<ApiResponse> {
    return this.delete(`/api/admin/roles/${id}`);
  }

  async getActiveRoles(): Promise<ApiResponse> {
    return this.get('/api/admin/roles/active');
  }

  async assignRole(roleId: string, workflowId: string): Promise<ApiResponse> {
    return this.post(`/api/admin/roles/${roleId}/assign`, { workflowId });
  }

  // Device type endpoints
  async getDeviceTypes(): Promise<ApiResponse> {
    return this.get('/api/admin/device-types');
  }

  async getDeviceType(id: string): Promise<ApiResponse> {
    return this.get(`/api/admin/device-types/${id}`);
  }

  async createDeviceType(data: any): Promise<ApiResponse> {
    return this.post('/api/admin/device-types', data);
  }

  async updateDeviceType(id: string, data: any): Promise<ApiResponse> {
    return this.put(`/api/admin/device-types/${id}`, data);
  }

  async deleteDeviceType(id: string): Promise<ApiResponse> {
    return this.delete(`/api/admin/device-types/${id}`);
  }

  async syncDeviceTypes(): Promise<ApiResponse> {
    return this.post('/api/admin/device-types/sync');
  }

  async getDeviceTypePolicies(id: string): Promise<ApiResponse> {
    return this.get(`/api/admin/device-types/${id}/policies`);
  }

  // Approval endpoints
  async getPendingApprovals(): Promise<ApiResponse> {
    return this.get('/api/approvals/pending');
  }

  async getApproval(id: string): Promise<ApiResponse> {
    return this.get(`/api/approvals/${id}`);
  }

  async createApproval(data: any): Promise<ApiResponse> {
    return this.post('/api/approvals', data);
  }

  async approveVersion(id: string, comment?: string): Promise<ApiResponse> {
    return this.post(`/api/approvals/${id}/approve`, { comment });
  }

  async rejectVersion(id: string, reason?: string): Promise<ApiResponse> {
    return this.post(`/api/approvals/${id}/reject`, { reason });
  }

  async cancelApproval(id: string): Promise<ApiResponse> {
    return this.post(`/api/approvals/${id}/cancel`);
  }

  async getProjectApprovals(projectId: string): Promise<ApiResponse> {
    return this.get(`/api/approvals/project/${projectId}`);
  }

  // Monitoring endpoints
  async getDashboard(): Promise<ApiResponse> {
    return this.get('/api/monitoring/dashboard');
  }

  async getHealth(): Promise<ApiResponse> {
    return this.get('/api/monitoring/health');
  }

  async getPerformance(): Promise<ApiResponse> {
    return this.get('/api/monitoring/performance');
  }

  async getActivity(): Promise<ApiResponse> {
    return this.get('/api/monitoring/activity');
  }

  async getAlerts(): Promise<ApiResponse> {
    return this.get('/api/monitoring/alerts');
  }

  async acknowledgeAlert(id: string): Promise<ApiResponse> {
    return this.post(`/api/monitoring/alerts/${id}/acknowledge`);
  }

  async getSystemStatus(): Promise<ApiResponse> {
    return this.get('/api/monitoring/system/status');
  }

  // Admin endpoints
  async getAdminPolicies(): Promise<ApiResponse> {
    return this.get('/api/admin/workflow/policies');
  }

  async getAdminPolicy(id: string): Promise<ApiResponse> {
    return this.get(`/api/admin/workflow/policies/${id}`);
  }

  async createAdminPolicy(data: any): Promise<ApiResponse> {
    return this.post('/api/admin/workflow/policies', data);
  }

  async updateAdminPolicy(id: string, data: any): Promise<ApiResponse> {
    return this.put(`/api/admin/workflow/policies/${id}`, data);
  }

  async deleteAdminPolicy(id: string): Promise<ApiResponse> {
    return this.delete(`/api/admin/workflow/policies/${id}`);
  }

  async getRoleTemplates(): Promise<ApiResponse> {
    return this.get('/api/admin/workflow/templates/roles');
  }

  async previewTemplate(data: any): Promise<ApiResponse> {
    return this.post('/api/admin/workflow/templates/preview', data);
  }

  async getOrganizationStats(): Promise<ApiResponse> {
    return this.get('/api/admin/workflow/stats/organization');
  }

  // Webhook endpoints
  async validateWebhook(url: string): Promise<ApiResponse> {
    return this.post('/api/webhooks/validate', { url });
  }

  async testWebhook(url: string): Promise<ApiResponse> {
    return this.post('/api/webhooks/test', { url });
  }

  async getWebhookHealth(): Promise<ApiResponse> {
    return this.get('/api/webhooks/health');
  }

  // Instance endpoints
  async getInstances(): Promise<ApiResponse> {
    return this.get('/api/workflow/instances');
  }

  async getInstance(id: string): Promise<ApiResponse> {
    return this.get(`/api/workflow/instances/${id}`);
  }

  async getInstanceStatus(id: string): Promise<ApiResponse> {
    return this.get(`/api/workflow/instances/${id}/status`);
  }

  async getInstanceSteps(id: string): Promise<ApiResponse> {
    return this.get(`/api/workflow/instances/${id}/steps`);
  }

  // Template endpoints
  async getTemplates(): Promise<ApiResponse> {
    return this.get('/api/workflow/templates');
  }

  async getTemplate(id: string): Promise<ApiResponse> {
    return this.get(`/api/workflow/templates/${id}`);
  }

  async createTemplate(data: any): Promise<ApiResponse> {
    return this.post('/api/workflow/templates', data);
  }

  async updateTemplate(id: string, data: any): Promise<ApiResponse> {
    return this.put(`/api/workflow/templates/${id}`, data);
  }

  async deleteTemplate(id: string): Promise<ApiResponse> {
    return this.delete(`/api/workflow/templates/${id}`);
  }

  // Audit endpoints
  async getAuditLogs(): Promise<ApiResponse> {
    return this.get('/api/workflow/audit/logs');
  }

  async getAuditLog(id: string): Promise<ApiResponse> {
    return this.get(`/api/workflow/audit/logs/${id}`);
  }

  async createAuditLog(data: any): Promise<ApiResponse> {
    return this.post('/api/workflow/audit/logs', data);
  }
} 