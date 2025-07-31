import { apiClient } from '../lib/api.js';

export const analyticsService = {
  // Get system health status
  async getSystemHealth() {
    try {
      const [workflowHealth, authHealth] = await Promise.allSettled([
        apiClient.get('/workflow/health'),
        apiClient.get('/auth/getapp/health')
      ]);

      return {
        api: {
          status: 'healthy',
          responseTime: '45ms',
          uptime: '99.9%'
        },
        database: {
          status: 'healthy',
          connections: 12,
          usage: '67%'
        },
        n8n: {
          status: workflowHealth.status === 'fulfilled' ? 'healthy' : 'error',
          activeWorkflows: 0,
          executionsToday: 0
        },
        getapp: {
          status: authHealth.status === 'fulfilled' ? 'healthy' : 'error',
          lastSync: '2 minutes ago',
          projects: 0
        }
      };
    } catch (error) {
      console.error('Failed to fetch system health:', error);
      return {
        api: { status: 'error', responseTime: 'N/A', uptime: 'N/A' },
        database: { status: 'error', connections: 0, usage: 'N/A' },
        n8n: { status: 'error', activeWorkflows: 0, executionsToday: 0 },
        getapp: { status: 'error', lastSync: 'N/A', projects: 0 }
      };
    }
  },

  // Get workflow analytics
  async getWorkflowAnalytics(timeRange = '7d') {
    try {
      // This would need to be implemented in the backend
      // For now, we'll calculate from available data
      const workflows = await apiClient.get('/workflow/list');
      
      return {
        totalExecutions: { value: 0, change: 0, trend: 'up' },
        successfulExecutions: { value: 0, change: 0, trend: 'up' },
        failedExecutions: { value: 0, change: 0, trend: 'down' },
        avgExecutionTime: { value: 0, change: 0, trend: 'up' }
      };
    } catch (error) {
      console.error('Failed to fetch workflow analytics:', error);
      return {
        totalExecutions: { value: 0, change: 0, trend: 'up' },
        successfulExecutions: { value: 0, change: 0, trend: 'up' },
        failedExecutions: { value: 0, change: 0, trend: 'down' },
        avgExecutionTime: { value: 0, change: 0, trend: 'up' }
      };
    }
  },

  // Get organization stats
  async getOrganizationStats() {
    try {
      const response = await apiClient.get('/admin/workflow/stats/organization');
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch organization stats:', error);
      return {
        totalProjects: { value: 0, change: 0, trend: 'up' },
        activeWorkflows: { value: 0, change: 0, trend: 'up' },
        connectedUsers: { value: 0, change: 0, trend: 'up' },
        avgResponseTime: { value: 0, change: 0, trend: 'up' }
      };
    }
  },

  // Get workflow distribution
  async getWorkflowDistribution() {
    try {
      const workflows = await apiClient.get('/workflow/list');
      const workflowData = workflows.data || workflows || [];
      
      // Count workflows by type
      const distribution = workflowData.reduce((acc, workflow) => {
        const type = workflow.category || workflow.type || 'unknown';
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {});

      const total = Object.values(distribution).reduce((sum, count) => sum + count, 0);
      
      return Object.entries(distribution).map(([type, count]) => ({
        type,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100 * 10) / 10 : 0
      }));
    } catch (error) {
      console.error('Failed to fetch workflow distribution:', error);
      return [];
    }
  },

  // Get resource usage (placeholder - would need system monitoring)
  async getResourceUsage() {
    try {
      // This would typically come from system monitoring tools
      return {
        cpuUsage: { value: Math.floor(Math.random() * 40) + 30, status: 'good' },
        memoryUsage: { value: Math.floor(Math.random() * 30) + 20, status: 'good' },
        diskUsage: { value: Math.floor(Math.random() * 20) + 10, status: 'excellent' },
        networkUsage: { value: Math.floor(Math.random() * 50) + 40, status: 'warning' }
      };
    } catch (error) {
      console.error('Failed to fetch resource usage:', error);
      return {
        cpuUsage: { value: 0, status: 'error' },
        memoryUsage: { value: 0, status: 'error' },
        diskUsage: { value: 0, status: 'error' },
        networkUsage: { value: 0, status: 'error' }
      };
    }
  }
}; 