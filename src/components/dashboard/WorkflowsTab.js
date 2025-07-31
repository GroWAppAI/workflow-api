'use client';

import React, { useState, useEffect } from 'react';
import { 
  Play, Pause, Square, Eye, MoreVertical, Filter, Search,
  Plus, GitBranch, Clock, CheckCircle2, AlertCircle, 
  Zap, Activity, Users, ArrowRight, Settings, Download
} from 'lucide-react';
import { workflowService } from '../../services/workflowService.js';
import { projectService } from '../../services/projectService.js';

// Workflow Canvas Component
const WorkflowCanvas = ({ workflow, onNodeClick }) => {
  const nodes = workflow.nodes || [];
  const connections = workflow.connections || [];

  return (
    <div className="relative w-full h-64 bg-gray-900/50 rounded-lg overflow-hidden">
      {/* Canvas Background */}
      <div className="absolute inset-0 opacity-20">
        <svg width="100%" height="100%" className="workflow-canvas">
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#374151" strokeWidth="1" opacity="0.3"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      {/* Workflow Nodes */}
      <div className="relative h-full p-4">
        <div className="flex items-center justify-center h-full space-x-8">
          {nodes.map((node, index) => (
            <React.Fragment key={node.id}>
              <div
                onClick={() => onNodeClick(node)}
                className={`workflow-node ${node.status === 'active' ? 'active' : ''} cursor-pointer transition-all duration-200 hover:shadow-lg`}
              >
                <div className="w-12 h-12 rounded-lg flex items-center justify-center text-white">
                  {React.createElement(node.icon, { className: "w-6 h-6" })}
                </div>
                <div className="text-xs text-center mt-2 text-gray-300 max-w-16 truncate">
                  {node.name}
                </div>
                {node.status === 'running' && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary-500 rounded-full animate-pulse"></div>
                )}
              </div>
              
              {index < nodes.length - 1 && (
                <ArrowRight className="w-4 h-4 text-gray-500" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

export default function WorkflowsTab() {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load workflows from API
      const workflowData = await workflowService.getWorkflows();
      
      // Enhance workflow data with additional information
      const enhancedWorkflows = await Promise.all(
        (workflowData || []).map(async (workflow) => {
          try {
            // Get workflow executions if available
            const executions = await workflowService.getWorkflowExecutions(workflow.id).catch(() => []);
            
            // Generate workflow nodes based on category and status
            const nodes = generateWorkflowNodes(workflow);
            
            return {
              id: workflow.id,
              name: workflow.name || `${workflow.category || 'Unknown'} Workflow`,
              project: workflow.projectName || 'Unknown Project',
              status: workflow.status || 'waiting',
              category: workflow.category || 'unknown',
              executions: executions.length || 0,
              successRate: calculateSuccessRate(executions),
              lastRun: formatLastRun(workflow.lastRun),
              duration: workflow.duration || 'N/A',
              nodes,
              connections: generateConnections(nodes)
            };
          } catch (err) {
            // If we can't get detailed info, return basic workflow info
            return {
              id: workflow.id,
              name: workflow.name || `${workflow.category || 'Unknown'} Workflow`,
              project: workflow.projectName || 'Unknown Project',
              status: workflow.status || 'waiting',
              category: workflow.category || 'unknown',
              executions: 0,
              successRate: 0,
              lastRun: 'Never',
              duration: 'N/A',
              nodes: generateWorkflowNodes(workflow),
              connections: []
            };
          }
        })
      );

      setWorkflows(enhancedWorkflows);
    } catch (err) {
      console.error('Failed to load workflows:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateWorkflowNodes = (workflow) => {
    const category = workflow.category || 'unknown';
    const status = workflow.status || 'waiting';
    
    // Generate nodes based on workflow category
    switch (category) {
      case 'dev-workflow':
        return [
          { id: 'trigger', name: 'Trigger', icon: Zap, status: status === 'running' ? 'completed' : 'waiting' },
          { id: 'validate', name: 'Validate', icon: CheckCircle2, status: status === 'running' ? 'completed' : 'waiting' },
          { id: 'build', name: 'Build', icon: Settings, status: status === 'running' ? 'running' : 'waiting' },
          { id: 'test', name: 'Test', icon: Activity, status: 'waiting' },
          { id: 'deploy', name: 'Deploy', icon: Upload, status: 'waiting' }
        ];
      case 'qa-workflow':
        return [
          { id: 'trigger', name: 'Trigger', icon: Zap, status: status === 'completed' ? 'completed' : 'waiting' },
          { id: 'test', name: 'E2E Tests', icon: Activity, status: status === 'completed' ? 'completed' : 'waiting' },
          { id: 'validate', name: 'Validate', icon: CheckCircle2, status: status === 'completed' ? 'completed' : 'waiting' },
          { id: 'report', name: 'Report', icon: Download, status: status === 'completed' ? 'completed' : 'waiting' }
        ];
      case 'deploy-workflow':
        return [
          { id: 'trigger', name: 'Trigger', icon: Zap, status: status === 'failed' ? 'completed' : 'waiting' },
          { id: 'prepare', name: 'Prepare', icon: Settings, status: status === 'failed' ? 'completed' : 'waiting' },
          { id: 'deploy', name: 'Deploy', icon: Upload, status: status === 'failed' ? 'failed' : 'waiting' }
        ];
      default:
        return [
          { id: 'start', name: 'Start', icon: Zap, status: 'waiting' },
          { id: 'process', name: 'Process', icon: Activity, status: 'waiting' },
          { id: 'end', name: 'End', icon: CheckCircle2, status: 'waiting' }
        ];
    }
  };

  const generateConnections = (nodes) => {
    if (nodes.length <= 1) return [];
    
    const connections = [];
    for (let i = 0; i < nodes.length - 1; i++) {
      connections.push({
        from: nodes[i].id,
        to: nodes[i + 1].id
      });
    }
    return connections;
  };

  const calculateSuccessRate = (executions) => {
    if (!executions || executions.length === 0) return 0;
    const successful = executions.filter(exec => exec.status === 'completed' || exec.status === 'success').length;
    return Math.round((successful / executions.length) * 100 * 10) / 10;
  };

  const formatLastRun = (lastRun) => {
    if (!lastRun) return 'Never';
    try {
      const date = new Date(lastRun);
      const now = new Date();
      const diffMs = now - date;
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHours / 24);
      
      if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
      if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      return 'Recently';
    } catch {
      return 'Never';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'running': return 'text-primary-400 bg-primary-500/20 border-primary-500/30';
      case 'completed': return 'text-success-400 bg-success-500/20 border-success-500/30';
      case 'failed': return 'text-error-400 bg-error-500/20 border-error-500/30';
      case 'paused': return 'text-warning-400 bg-warning-500/20 border-warning-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const handleNodeClick = (node) => {
    console.log('Node clicked:', node);
    // Handle node click - could open details modal or navigate to node configuration
  };

  const filteredWorkflows = workflows.filter(workflow => {
    const matchesSearch = workflow.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         workflow.project.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || workflow.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-gray-400">Loading workflows...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-error-400 mx-auto mb-4" />
          <div className="text-lg font-medium text-white mb-2">Failed to load workflows</div>
          <div className="text-gray-400 mb-4">{error}</div>
          <button
            onClick={loadWorkflows}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Workflows</h2>
          <p className="text-gray-400 text-sm">Design, monitor, and manage your n8n workflows</p>
        </div>
        <button className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          New Workflow
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search workflows..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="modern-input pl-10 pr-4 py-2 w-full"
          />
        </div>
        
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="modern-select"
        >
          <option value="all">All Status</option>
          <option value="running">Running</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="paused">Paused</option>
        </select>
        
        <button className="btn-ghost p-2">
          <Filter className="w-4 h-4" />
        </button>
      </div>

      {/* Workflows List */}
      <div className="space-y-6">
        {filteredWorkflows.map((workflow) => (
          <div key={workflow.id} className="modern-card p-6">
            {/* Workflow Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-lg font-semibold text-white">{workflow.name}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(workflow.status)}`}>
                    {workflow.status}
                  </span>
                </div>
                <p className="text-sm text-gray-400">{workflow.project} • {workflow.category}</p>
              </div>
              
              <div className="flex items-center space-x-2">
                <button className="btn-ghost p-2">
                  <Play className="w-4 h-4" />
                </button>
                <button className="btn-ghost p-2">
                  <Eye className="w-4 h-4" />
                </button>
                <button className="btn-ghost p-2">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Workflow Canvas */}
            <div className="mb-6">
              <WorkflowCanvas workflow={workflow} onNodeClick={handleNodeClick} />
            </div>

            {/* Workflow Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-white">{workflow.executions}</div>
                <div className="text-xs text-gray-400">Executions</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-success-400">{workflow.successRate}%</div>
                <div className="text-xs text-gray-400">Success Rate</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary-400">{workflow.duration}</div>
                <div className="text-xs text-gray-400">Avg Duration</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-300">{workflow.lastRun}</div>
                <div className="text-xs text-gray-400">Last Run</div>
              </div>
            </div>

            {/* Workflow Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-700">
              <div className="flex items-center space-x-2">
                <span className="text-xs text-gray-400">{workflow.nodes.length} nodes</span>
                <span className="text-xs text-gray-500">•</span>
                <span className="text-xs text-gray-400">{workflow.connections.length} connections</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <button className="btn-ghost text-xs px-3 py-1">
                  <Activity className="w-3 h-3 mr-1" />
                  View Logs
                </button>
                <button className="btn-ghost text-xs px-3 py-1">
                  <Settings className="w-3 h-3 mr-1" />
                  Configure
                </button>
                <button className="btn-primary text-xs px-3 py-1">
                  <Play className="w-3 h-3 mr-1" />
                  Execute
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredWorkflows.length === 0 && (
        <div className="text-center py-12">
          <Activity className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-400 mb-2">No workflows found</h3>
          <p className="text-sm text-gray-500 mb-4">
            {searchTerm ? 'Try adjusting your search terms' : 'Get started by creating your first workflow'}
          </p>
          <button className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Create Workflow
          </button>
        </div>
      )}
    </div>
  );
}

// Upload component for the node icon
const Upload = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
); 