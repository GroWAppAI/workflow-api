'use client';

import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Filter, MoreVertical, Eye, Play, 
  Users, GitBranch, Clock, CheckCircle2, AlertCircle,
  ExternalLink, Settings, Star, Workflow, Activity
} from 'lucide-react';
import { projectService } from '../../services/projectService.js';
import { workflowService } from '../../services/workflowService.js';

export default function ProjectsTab() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load GetApp projects and regular projects
      const [getAppProjects, regularProjects] = await Promise.allSettled([
        projectService.getGetAppProjects(),
        projectService.getProjects()
      ]);

      let allProjects = [];

      // Process GetApp projects
      if (getAppProjects.status === 'fulfilled') {
        const getAppData = getAppProjects.value || [];
        
        // Enhance GetApp projects with workflow data
        for (const project of getAppData) {
          try {
            // Try to get workflows for this project
            const workflows = await projectService.getProjectWorkflows(`getapp-${project.id}`).catch(() => []);
            const projectStatus = await projectService.getProjectStatus(`getapp-${project.id}`).catch(() => ({ status: 'unknown' }));
            
            allProjects.push({
              id: `getapp-${project.id}`,
              name: project.name || 'Unnamed Project',
              description: project.description || 'No description available',
              type: project.suggestedProjectType || 'web-app',
              status: projectStatus.status || 'development',
              progress: calculateProgress(workflows),
              workflows: workflows.map(wf => ({
                id: wf.id,
                name: wf.name || wf.category || 'Unknown Workflow',
                status: wf.status || 'waiting',
                executions: wf.executions || 0
              })),
              members: project.members || [],
              lastActivity: project.updatedAt ? formatLastActivity(project.updatedAt) : 'Unknown',
              getAppProjectId: project.id,
              tags: generateTags(project)
            });
          } catch (err) {
            // If we can't get detailed info, add basic project info
            allProjects.push({
              id: `getapp-${project.id}`,
              name: project.name || 'Unnamed Project',
              description: project.description || 'No description available',
              type: project.suggestedProjectType || 'web-app',
              status: 'development',
              progress: 0,
              workflows: [],
              members: project.members || [],
              lastActivity: 'Unknown',
              getAppProjectId: project.id,
              tags: generateTags(project)
            });
          }
        }
      }

      // Process regular projects
      if (regularProjects.status === 'fulfilled') {
        const regularData = regularProjects.value || [];
        allProjects = [...allProjects, ...regularData];
      }

      setProjects(allProjects);
    } catch (err) {
      console.error('Failed to load projects:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateProgress = (workflows) => {
    if (!workflows || workflows.length === 0) return 0;
    const completedWorkflows = workflows.filter(wf => wf.status === 'completed').length;
    return Math.round((completedWorkflows / workflows.length) * 100);
  };

  const formatLastActivity = (dateString) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffHours / 24);
      
      if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
      if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      return 'Recently';
    } catch {
      return 'Unknown';
    }
  };

  const generateTags = (project) => {
    const tags = [];
    if (project.suggestedProjectType) tags.push(project.suggestedProjectType);
    if (project.name) {
      const name = project.name.toLowerCase();
      if (name.includes('ui') || name.includes('frontend')) tags.push('frontend');
      if (name.includes('api') || name.includes('service')) tags.push('backend');
      if (name.includes('delivery')) tags.push('delivery');
      if (name.includes('device')) tags.push('device');
      if (name.includes('upload')) tags.push('upload');
    }
    return tags;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-success-400 bg-success-500/20 border-success-500/30';
      case 'development': return 'text-warning-400 bg-warning-500/20 border-warning-500/30';
      case 'paused': return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
      case 'error': return 'text-error-400 bg-error-500/20 border-error-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getWorkflowStatusColor = (status) => {
    switch (status) {
      case 'running': return 'text-primary-400 bg-primary-500/20 border-primary-500/30';
      case 'completed': return 'text-success-400 bg-success-500/20 border-success-500/30';
      case 'waiting': return 'text-warning-400 bg-warning-500/20 border-warning-500/30';
      case 'failed': return 'text-error-400 bg-error-500/20 border-error-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === 'all' || project.type === filterType;
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-gray-400">Loading projects...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-error-400 mx-auto mb-4" />
          <div className="text-lg font-medium text-white mb-2">Failed to load projects</div>
          <div className="text-gray-400 mb-4">{error}</div>
          <button
            onClick={loadProjects}
            className="btn-primary"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-error-400 mx-auto mb-4" />
          <div className="text-lg font-medium text-white mb-2">Failed to load projects</div>
          <div className="text-gray-400 mb-4">{error}</div>
          <button
            onClick={loadProjects}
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
          <h2 className="text-xl font-semibold text-white">Projects</h2>
          <p className="text-gray-400 text-sm">Manage your GetApp projects and their workflows</p>
        </div>
        <button className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="modern-input pl-10 pr-4 py-2 w-full"
          />
        </div>
        
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="modern-select"
        >
          <option value="all">All Types</option>
          <option value="web-app">Web Apps</option>
          <option value="microservice">Microservices</option>
          <option value="mobile-app">Mobile Apps</option>
        </select>
        
        <button className="btn-ghost p-2">
          <Filter className="w-4 h-4" />
        </button>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-6">
        {filteredProjects.map((project) => (
          <div key={project.id} className="group relative modern-card p-6 hover:shadow-glow-lg hover:scale-[1.01] transition-all duration-300">
            {/* Project Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-3 mb-2">
                  {/* Project Icon */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    project.health?.status === 'active' ? 'bg-gradient-to-br from-green-500 to-green-600' :
                    project.health?.status === 'healthy' ? 'bg-gradient-to-br from-blue-500 to-blue-600' :
                    project.health?.status === 'minimal' ? 'bg-gradient-to-br from-yellow-500 to-yellow-600' :
                    'bg-gradient-to-br from-gray-500 to-gray-600'
                  }`}>
                    <GitBranch className="w-5 h-5 text-white" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-white truncate group-hover:text-primary-400 transition-colors">
                      {project.name}
                    </h3>
                    <div className="flex items-center space-x-2 text-sm text-gray-400">
                      <span>{project.suggestedProjectType || project.type}</span>
                      {project.source && (
                        <>
                          <span className="w-1 h-1 bg-gray-500 rounded-full"></span>
                          <span className="text-xs">{project.source}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                
                <p className="text-sm text-gray-400 mb-3 line-clamp-2">{project.description}</p>
                
                {/* Enhanced Tags */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {/* Project Type Tag */}
                  <span className="px-2 py-1 bg-primary-500/20 text-primary-400 border border-primary-500/30 rounded-md text-xs font-medium">
                    {project.suggestedProjectType || project.type}
                  </span>
                  
                  {/* Member Count Tag */}
                  {project.members && project.members.length > 0 && (
                    <span className="px-2 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-md text-xs">
                      {project.members.length} members
                    </span>
                  )}
                  
                  {/* Health Tag */}
                  {project.health && (
                    <span className={`px-2 py-1 rounded-md text-xs font-medium border ${
                      project.health.status === 'active' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                      project.health.status === 'healthy' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                      project.health.status === 'minimal' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' :
                      'bg-gray-500/20 text-gray-400 border-gray-500/30'
                    }`}>
                      {project.health.reason}
                    </span>
                  )}
                  
                  {/* Additional project tags */}
                  {project.projectTags && project.projectTags.slice(0, 2).map((tag, index) => (
                    <span key={index} className="px-2 py-1 bg-gray-700/50 text-gray-300 rounded-md text-xs">
                      {tag.replace(/^(tech|domain):/, '')}
                    </span>
                  ))}
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex flex-col items-end space-y-2">
                <div className="flex items-center space-x-1">
                  <button className="btn-ghost p-2 hover:text-yellow-400 transition-colors" title="Add to favorites">
                    <Star className="w-4 h-4" />
                  </button>
                  <button className="btn-ghost p-2 hover:text-gray-300 transition-colors" title="More options">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
                
                {/* Status Badge */}
                <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(project.status || 'active')}`}>
                  {project.isActive ? 'Active' : project.status || 'Unknown'}
                </span>
              </div>
            </div>

            {/* Progress */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-400">Progress</span>
                <span className="text-sm text-white font-medium">{project.progress}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-primary-500 to-accent-500 h-2 rounded-full transition-all"
                  style={{ width: `${project.progress}%` }}
                ></div>
              </div>
            </div>

            {/* Workflows */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-white">Workflows</span>
                <span className="text-xs text-gray-400">{project.workflows.length} active</span>
              </div>
              <div className="space-y-2">
                {project.workflows.map((workflow) => (
                  <div key={workflow.id} className="flex items-center justify-between p-2 bg-gray-800/50 rounded">
                    <div className="flex items-center space-x-3">
                      <Workflow className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-white">{workflow.name}</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium border ${getWorkflowStatusColor(workflow.status)}`}>
                        {workflow.status}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-400">{workflow.executions} runs</span>
                      <button className="btn-ghost p-1">
                        <Eye className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Members */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-white">Team</span>
                <span className="text-xs text-gray-400">{project.members.length} members</span>
              </div>
              <div className="flex items-center space-x-2">
                {project.members.slice(0, 4).map((member) => (
                  <div key={member.id} className="relative group">
                    <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-sm">
                      {member.avatar}
                    </div>
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {member.name} - {member.role}
                    </div>
                  </div>
                ))}
                {project.members.length > 4 && (
                  <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-xs text-gray-400">
                    +{project.members.length - 4}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-700">
              <div className="flex items-center space-x-4 text-xs text-gray-400">
                <span className="flex items-center space-x-1">
                  <Clock className="w-3 h-3" />
                  <span>{project.lastActivity}</span>
                </span>
                <span className="flex items-center space-x-1">
                  <ExternalLink className="w-3 h-3" />
                  <span>GetApp #{project.getAppProjectId}</span>
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <button className="btn-ghost text-xs px-3 py-1">
                  <Activity className="w-3 h-3 mr-1" />
                  View Details
                </button>
                <button className="btn-primary text-xs px-3 py-1">
                  <Play className="w-3 h-3 mr-1" />
                  Run Workflow
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredProjects.length === 0 && (
        <div className="text-center py-12">
          <GitBranch className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-400 mb-2">No projects found</h3>
          <p className="text-sm text-gray-500 mb-4">
            {searchTerm ? 'Try adjusting your search terms' : 'Get started by creating your first project'}
          </p>
          <button className="btn-primary">
            <Plus className="w-4 h-4 mr-2" />
            Create Project
          </button>
        </div>
      )}
    </div>
  );
} 