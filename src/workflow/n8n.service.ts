import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { N8nHealth, N8nWorkflow, N8nExecution } from './dto/base.dto';
import { N8N_API_KEYS, getN8nUrl } from '../config/keys';

@Injectable()
export class N8nService {
  private readonly logger = new Logger(N8nService.name);
  protected client: AxiosInstance;

  constructor(private configService: ConfigService) {
    const baseURL = getN8nUrl();
    const apiKey = N8N_API_KEYS['getapp-workflow-key'];

    if (!apiKey) {
      throw new Error('getapp-workflow-key is not configured');
    }

    this.client = axios.create({
      baseURL,
      headers: {
        'X-N8N-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
    });

    // Add response interceptor for debugging
    this.client.interceptors.response.use(
      response => response,
      error => {
        this.logger.error(`N8n API Error: ${error.response?.status} ${error.response?.data?.message || error.message}`);
        return Promise.reject(error);
      },
    );
  }

  async getHealth(): Promise<N8nHealth> {
    const response = await this.client.get<any>('/rest/settings');
    return {
      status: 'ok',
      version: response.data.data?.versionCli || response.data.version || '1.0.0',
      n8nUrl: getN8nUrl(),
      instanceId: response.data.data?.instanceId?.substring(0, 8) + '...',
    };
  }

  async createWorkflow(workflow: any): Promise<N8nWorkflow> {
    // Remove fields that are read-only or not allowed during creation
    // n8n API only accepts: name, nodes, connections, settings
    const workflowData = {
      name: workflow.name,
      nodes: workflow.nodes || [],
      connections: workflow.connections || {},
      settings: workflow.settings || {
        saveExecutionProgress: true,
        saveManualExecutions: true,
        saveDataErrorExecution: 'all',
        saveDataSuccessExecution: 'all',
        executionTimeout: 3600,
        timezone: 'UTC',
      },
    };

    const response = await this.client.post<N8nWorkflow>('/api/v1/workflows', workflowData);
    return response.data;
  }

  async listWorkflows(): Promise<N8nWorkflow[]> {
    const response = await this.client.get<{ data: N8nWorkflow[] }>('/api/v1/workflows');
    // n8n API returns { data: [...] } format
    return response.data.data || response.data;
  }

    async getWorkflow(id: string | number): Promise<N8nWorkflow> {
    try {
      const response = await this.client.get<N8nWorkflow>(`/api/v1/workflows/${id}`);
      this.logger.debug(`Fetched workflow: ${response.data.name} (${id})`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`Error fetching workflow ${id}: ${error.response?.status} ${error.response?.data?.message || error.message}`);
      throw error;
    }
  }

  async activateWorkflow(id: string | number, active: boolean): Promise<N8nWorkflow> {
    try {
      // First get the current workflow to get its complete data
      const currentWorkflow = await this.getWorkflow(id);
      
      // Update workflow with active status using PUT method
      // n8n API requires the complete workflow data including name, nodes, connections
      const updatePayload = {
        name: currentWorkflow.name,
        active: active,
        nodes: currentWorkflow.nodes || [],
        connections: currentWorkflow.connections || {},
        settings: currentWorkflow.settings || {}
      };
      
      const response = await this.client.put<N8nWorkflow>(`/api/v1/workflows/${id}`, updatePayload);
      return response.data;
    } catch (error: any) {
      // Log error without sensitive details
      this.logger.error(`Failed to ${active ? 'activate' : 'deactivate'} workflow ${id}: ${error.response?.status} ${error.response?.data?.message || error.message}`);
      throw error;
    }
  }

  async deleteWorkflow(id: string | number): Promise<void> {
    await this.client.delete(`/api/v1/workflows/${id}`);
  }

  async executeWorkflow(id: string | number, data: Record<string, any>): Promise<N8nExecution> {
    const response = await this.client.post<N8nExecution>(`/api/v1/workflows/${id}/execute`, {
      data,
    });
    return response.data;
  }

  async getExecution(id: string): Promise<N8nExecution> {
    const response = await this.client.get<N8nExecution>(`/api/v1/executions/${id}`);
    return response.data;
  }

  async getExecutions(workflowId: string | number, limit: number = 50): Promise<N8nExecution[]> {
    const response = await this.client.get<{ results: N8nExecution[] }>('/api/v1/executions', {
      params: {
        workflowId,
        limit,
      },
    });
    return response.data.results;
  }

  async stopExecution(id: string): Promise<void> {
    await this.client.post(`/api/v1/executions/${id}/stop`);
  }
} 