'use client';

import React, { useState, useEffect } from 'react';
import { 
  GitBranch, Activity, CheckCircle2, AlertTriangle, 
  TrendingUp, TrendingDown, ExternalLink, Zap, 
  Server, Database, Shield, Clock, Users, Workflow
} from 'lucide-react';
import { analyticsService } from '../../services/analyticsService.js';
import { projectService } from '../../services/projectService.js';
import { workflowService } from '../../services/workflowService.js';

export default function OverviewTab() {
  const [systemHealth, setSystemHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load data from real APIs
      const [healthData, orgStats, workflows, projects] = await Promise.allSettled([
        analyticsService.getSystemHealth(),
        analyticsService.getOrganizationStats(),
        workflowService.getWorkflows(),
        projectService.getGetAppProjects()
      ]);

      // Set system health
      if (healthData.status === 'fulfilled') {
        const health = healthData.value;
        // Update with actual workflow and project counts
        if (workflows.status === 'fulfilled') {
          const workflowData = workflows.value || [];
          health.n8n.activeWorkflows = workflowData.length;
        }
        if (projects.status === 'fulfilled') {
          const projectData = projects.value || [];
          health.getapp.projects = projectData.length;
        }
        setSystemHealth(health);
      }

      // Set metrics from organization stats or calculate from data
      let calculatedMetrics = {
        totalProjects: { value: 0, change: 0, trend: 'up' },
        activeWorkflows: { value: 0, change: 0, trend: 'up' },
        executionsToday: { value: 0, change: 0, trend: 'up' },
        successRate: { value: 0, change: 0, trend: 'up' },
        connectedUsers: { value: 0, change: 0, trend: 'up' },
        avgResponseTime: { value: 0, change: 0, trend: 'up' }
      };

      // Use org stats if available
      if (orgStats.status === 'fulfilled') {
        calculatedMetrics = { ...calculatedMetrics, ...orgStats.value };
      }

      // Update with actual counts
      if (projects.status === 'fulfilled') {
        calculatedMetrics.totalProjects.value = (projects.value || []).length;
      }
      if (workflows.status === 'fulfilled') {
        calculatedMetrics.activeWorkflows.value = (workflows.value || []).length;
      }

      setMetrics(calculatedMetrics);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy': return 'text-success-400 bg-success-500/20 border-success-500/30';
      case 'warning': return 'text-warning-400 bg-warning-500/20 border-warning-500/30';
      case 'error': return 'text-error-400 bg-error-500/20 border-error-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getTrendIcon = (trend) => {
    return trend === 'up' ? TrendingUp : TrendingDown;
  };

  const getTrendColor = (trend) => {
    return trend === 'up' ? 'text-success-400' : 'text-error-400';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-gray-400">Loading overview...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="w-12 h-12 text-error-400 mx-auto mb-4" />
          <div className="text-lg font-medium text-white mb-2">Failed to load dashboard data</div>
          <div className="text-gray-400 mb-4">{error}</div>
          <button
            onClick={loadDashboardData}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!systemHealth || !metrics) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-lg font-medium text-gray-400 mb-2">No data available</div>
          <button
            onClick={loadDashboardData}
            className="btn-primary"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Quick Stats */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-6">System Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="modern-card p-6 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-primary-500/20 rounded-lg">
                <GitBranch className="w-6 h-6 text-primary-400" />
              </div>
              <div className={`flex items-center space-x-1 ${getTrendColor(metrics.totalProjects.trend)}`}>
                {React.createElement(getTrendIcon(metrics.totalProjects.trend), { className: "w-4 h-4" })}
                <span className="text-sm font-medium">+{metrics.totalProjects.change}</span>
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-2">{metrics.totalProjects.value}</div>
            <div className="text-sm text-gray-400">Active Projects</div>
          </div>

          <div className="modern-card p-6 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-accent-500/20 rounded-lg">
                <Workflow className="w-6 h-6 text-accent-400" />
              </div>
              <div className={`flex items-center space-x-1 ${getTrendColor(metrics.activeWorkflows.trend)}`}>
                {React.createElement(getTrendIcon(metrics.activeWorkflows.trend), { className: "w-4 h-4" })}
                <span className="text-sm font-medium">+{metrics.activeWorkflows.change}</span>
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-2">{metrics.activeWorkflows.value}</div>
            <div className="text-sm text-gray-400">Running Workflows</div>
          </div>

          <div className="modern-card p-6 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-success-500/20 rounded-lg">
                <Activity className="w-6 h-6 text-success-400" />
              </div>
              <div className={`flex items-center space-x-1 ${getTrendColor(metrics.executionsToday.trend)}`}>
                {React.createElement(getTrendIcon(metrics.executionsToday.trend), { className: "w-4 h-4" })}
                <span className="text-sm font-medium">+{metrics.executionsToday.change}</span>
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-2">{metrics.executionsToday.value.toLocaleString()}</div>
            <div className="text-sm text-gray-400">Executions Today</div>
          </div>

          <div className="modern-card p-6 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-success-500/20 rounded-lg">
                <CheckCircle2 className="w-6 h-6 text-success-400" />
              </div>
              <div className={`flex items-center space-x-1 ${getTrendColor(metrics.successRate.trend)}`}>
                {React.createElement(getTrendIcon(metrics.successRate.trend), { className: "w-4 h-4" })}
                <span className="text-sm font-medium">+{metrics.successRate.change}%</span>
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-2">{metrics.successRate.value}%</div>
            <div className="text-sm text-gray-400">Success Rate</div>
          </div>

          <div className="modern-card p-6 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-primary-500/20 rounded-lg">
                <Users className="w-6 h-6 text-primary-400" />
              </div>
              <div className={`flex items-center space-x-1 ${getTrendColor(metrics.connectedUsers.trend)}`}>
                {React.createElement(getTrendIcon(metrics.connectedUsers.trend), { className: "w-4 h-4" })}
                <span className="text-sm font-medium">+{metrics.connectedUsers.change}</span>
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-2">{metrics.connectedUsers.value}</div>
            <div className="text-sm text-gray-400">Connected Users</div>
          </div>

          <div className="modern-card p-6 hover-lift">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-warning-500/20 rounded-lg">
                <Clock className="w-6 h-6 text-warning-400" />
              </div>
              <div className={`flex items-center space-x-1 ${getTrendColor(metrics.avgResponseTime.trend)}`}>
                {React.createElement(getTrendIcon(metrics.avgResponseTime.trend), { className: "w-4 h-4" })}
                <span className="text-sm font-medium">-{metrics.avgResponseTime.change}ms</span>
              </div>
            </div>
            <div className="text-3xl font-bold text-white mb-2">{metrics.avgResponseTime.value}ms</div>
            <div className="text-sm text-gray-400">Avg Response Time</div>
          </div>
        </div>
      </div>

      {/* System Health */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-6">System Health</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="modern-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Server className="w-6 h-6 text-primary-400" />
                <span className="font-medium text-white">API Server</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(systemHealth.api.status)}`}>
                {systemHealth.api.status}
              </span>
            </div>
            <div className="space-y-2 text-sm text-gray-400">
              <div className="flex justify-between">
                <span>Response Time:</span>
                <span className="text-white">{systemHealth.api.responseTime}</span>
              </div>
              <div className="flex justify-between">
                <span>Uptime:</span>
                <span className="text-white">{systemHealth.api.uptime}</span>
              </div>
            </div>
          </div>

          <div className="modern-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Database className="w-6 h-6 text-success-400" />
                <span className="font-medium text-white">Database</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(systemHealth.database.status)}`}>
                {systemHealth.database.status}
              </span>
            </div>
            <div className="space-y-2 text-sm text-gray-400">
              <div className="flex justify-between">
                <span>Connections:</span>
                <span className="text-white">{systemHealth.database.connections}</span>
              </div>
              <div className="flex justify-between">
                <span>Usage:</span>
                <span className="text-white">{systemHealth.database.usage}</span>
              </div>
            </div>
          </div>

          <div className="modern-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Zap className="w-6 h-6 text-warning-400" />
                <span className="font-medium text-white">n8n Engine</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(systemHealth.n8n.status)}`}>
                {systemHealth.n8n.status}
              </span>
            </div>
            <div className="space-y-2 text-sm text-gray-400">
              <div className="flex justify-between">
                <span>Active Workflows:</span>
                <span className="text-white">{systemHealth.n8n.activeWorkflows}</span>
              </div>
              <div className="flex justify-between">
                <span>Executions Today:</span>
                <span className="text-white">{systemHealth.n8n.executionsToday}</span>
              </div>
            </div>
          </div>

          <div className="modern-card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <ExternalLink className="w-6 h-6 text-accent-400" />
                <span className="font-medium text-white">GetApp API</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(systemHealth.getapp.status)}`}>
                {systemHealth.getapp.status}
              </span>
            </div>
            <div className="space-y-2 text-sm text-gray-400">
              <div className="flex justify-between">
                <span>Projects:</span>
                <span className="text-white">{systemHealth.getapp.projects}</span>
              </div>
              <div className="flex justify-between">
                <span>Last Sync:</span>
                <span className="text-white">{systemHealth.getapp.lastSync}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button className="modern-card p-6 hover-lift text-left group transition-all duration-200">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-primary-500/20 rounded-lg group-hover:bg-primary-500/30 transition-colors">
                <GitBranch className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <div className="font-medium text-white">Create New Project</div>
                <div className="text-sm text-gray-400">Initialize workflows for a new project</div>
              </div>
            </div>
          </button>

          <button className="modern-card p-6 hover-lift text-left group transition-all duration-200">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-accent-500/20 rounded-lg group-hover:bg-accent-500/30 transition-colors">
                <Workflow className="w-6 h-6 text-accent-400" />
              </div>
              <div>
                <div className="font-medium text-white">Design Workflow</div>
                <div className="text-sm text-gray-400">Create or edit workflow templates</div>
              </div>
            </div>
          </button>

          <button className="modern-card p-6 hover-lift text-left group transition-all duration-200">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-success-500/20 rounded-lg group-hover:bg-success-500/30 transition-colors">
                <ExternalLink className="w-6 h-6 text-success-400" />
              </div>
              <div>
                <div className="font-medium text-white">Sync GetApp</div>
                <div className="text-sm text-gray-400">Sync projects from GetApp API</div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
} 