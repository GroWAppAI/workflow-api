import { apiClient } from '../lib/api.js';

export const workflowService = {
  // Get all workflows with enhanced n8n data
  async getWorkflows() {
    try {
      console.log('🔄 Fetching workflows from n8n via NestJS API...');
      const response = await apiClient.get('/workflow/list');
      
      const workflows = response.data || response || [];
      console.log(`✅ Retrieved ${workflows.length} workflows from n8n`);
      
      // Enhance workflow data with metadata
      return workflows.map(workflow => this.enhanceWorkflowData(workflow));
    } catch (error) {
      console.error('❌ Failed to fetch workflows from n8n:', error);
      return [];
    }
  },

  // Helper method to enhance workflow data
  enhanceWorkflowData(workflow) {
    const enhanced = {
      ...workflow,
      // Ensure required fields
      id: workflow.id || workflow.n8nWorkflowId,
      name: workflow.name || 'Unnamed Workflow',
      active: workflow.active !== undefined ? workflow.active : false,
      // Add metadata
      source: 'n8n',
      lastSync: new Date().toISOString(),
      // Parse tags for project association
      projectId: this.extractProjectIdFromTags(workflow.tags || []),
      projectTags: this.extractProjectTags(workflow.tags || []),
      // Analyze workflow complexity
      complexity: this.analyzeWorkflowComplexity(workflow),
      // Status information
      status: this.determineWorkflowStatus(workflow),
      // Execution stats
      executionStats: {
        total: workflow.totalExecutions || 0,
        success: workflow.successfulExecutions || 0,
        failed: workflow.failedExecutions || 0,
        running: workflow.runningExecutions || 0
      }
    };

    return enhanced;
  },

  // Extract project ID from workflow tags
  extractProjectIdFromTags(tags) {
    const projectTag = tags.find(tag => tag.startsWith('project-id:'));
    return projectTag ? projectTag.split(':')[1] : null;
  },

  // Extract project-related tags
  extractProjectTags(tags) {
    return tags.filter(tag => 
      tag.startsWith('project:') || 
      tag.startsWith('tech:') || 
      tag.startsWith('domain:') ||
      tag.startsWith('members:')
    );
  },

  // Analyze workflow complexity
  analyzeWorkflowComplexity(workflow) {
    const nodeCount = workflow.nodes?.length || 0;
    const connectionCount = workflow.connections?.length || 0;
    
    let complexity = 'simple';
    let score = 0;
    
    if (nodeCount > 10 || connectionCount > 15) {
      complexity = 'complex';
      score = 3;
    } else if (nodeCount > 5 || connectionCount > 8) {
      complexity = 'moderate';
      score = 2;
    } else {
      complexity = 'simple';
      score = 1;
    }
    
    return { level: complexity, score, nodeCount, connectionCount };
  },

  // Determine workflow status
  determineWorkflowStatus(workflow) {
    if (!workflow.active) return { status: 'inactive', color: 'gray' };
    if (workflow.runningExecutions > 0) return { status: 'running', color: 'blue' };
    if (workflow.failedExecutions > workflow.successfulExecutions) return { status: 'issues', color: 'red' };
    return { status: 'healthy', color: 'green' };
  },

  // Get workflow by ID
  async getWorkflow(workflowId) {
    try {
      const response = await apiClient.get(`/workflow/view/${workflowId}`);
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch workflow:', error);
      return null;
    }
  },

  // Get workflow executions
  async getWorkflowExecutions(workflowId) {
    try {
      const response = await apiClient.get(`/workflow/executions/${workflowId}`);
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch workflow executions:', error);
      return [];
    }
  },

  // Get workflow health status
  async getWorkflowHealth() {
    try {
      const response = await apiClient.get('/workflow/health');
      return response;
    } catch (error) {
      console.error('Failed to fetch workflow health:', error);
      return { status: 'error', message: error.message };
    }
  },

  // Execute workflow
  async executeWorkflow(workflowId, data = {}) {
    try {
      const response = await apiClient.post('/workflow/run', {
        workflowId,
        ...data
      });
      return response;
    } catch (error) {
      console.error('Failed to execute workflow:', error);
      throw error;
    }
  },

  // Get execution status
  async getExecutionStatus(executionId) {
    try {
      const response = await apiClient.get(`/workflow/status/${executionId}`);
      return response;
    } catch (error) {
      console.error('Failed to fetch execution status:', error);
      return null;
    }
  },

  // Cancel workflow execution
  async cancelExecution(executionId) {
    try {
      const response = await apiClient.post(`/workflow/cancel/${executionId}`);
      return response;
    } catch (error) {
      console.error('Failed to cancel execution:', error);
      throw error;
    }
  }
}; 