import { apiClient } from '../lib/api.js';

export const projectService = {
  // Get all projects
  async getProjects() {
    try {
      const response = await apiClient.get('/projects');
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch projects:', error);
      return [];
    }
  },

  // Get GetApp projects with enhanced validation
  async getGetAppProjects() {
    try {
      console.log('🔍 Fetching GetApp projects from API...');
      const response = await apiClient.get('/workflow/projects/getapp/list');
      
      if (!response || (!response.success && !response.projects && !response.data)) {
        console.warn('⚠️ GetApp API returned empty or invalid response:', response);
        return [];
      }
      
      const projects = response.projects || response.data || [];
      console.log(`✅ Retrieved ${projects.length} GetApp projects`);
      
      // Validate and enhance project data
      return projects.map(project => this.enhanceProjectData(project));
    } catch (error) {
      console.error('❌ Failed to fetch GetApp projects:', error);
      // Return empty array but log detailed error
      return [];
    }
  },

  // Helper method to enhance project data
  enhanceProjectData(project) {
    return {
      ...project,
      // Ensure required fields exist
      id: project.id || project.originalId || Math.random().toString(36).substr(2, 9),
      name: project.name || 'Unnamed Project',
      description: project.description || 'No description available',
      members: Array.isArray(project.members) ? project.members : [],
      suggestedProjectType: project.suggestedProjectType || 'web-app',
      // Add metadata
      source: 'getapp-api',
      lastSync: new Date().toISOString(),
      // Calculate member roles distribution
      memberRoles: this.getMemberRolesDistribution(project.members || []),
      // Project health based on member activity
      health: this.calculateProjectHealth(project),
      // Status indicators
      hasWorkflows: false, // Will be updated when workflows are loaded
      isActive: (project.members || []).length > 0
    };
  },

  // Helper method to analyze member roles
  getMemberRolesDistribution(members) {
    const roleCount = {};
    const roleStats = { total: members.length, unique: 0 };
    
    members.forEach(member => {
      const role = member.role || 'unknown';
      roleCount[role] = (roleCount[role] || 0) + 1;
    });
    
    roleStats.unique = Object.keys(roleCount).length;
    return { distribution: roleCount, stats: roleStats };
  },

  // Calculate project health score
  calculateProjectHealth(project) {
    const members = project.members || [];
    const memberCount = members.length;
    
    if (memberCount === 0) return { status: 'inactive', score: 0, reason: 'No team members' };
    if (memberCount < 3) return { status: 'minimal', score: 25, reason: 'Small team' };
    if (memberCount < 8) return { status: 'healthy', score: 75, reason: 'Good team size' };
    return { status: 'active', score: 100, reason: 'Large active team' };
  },

  // Get project by ID
  async getProject(projectId) {
    try {
      const response = await apiClient.get(`/projects/${projectId}`);
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch project:', error);
      return null;
    }
  },

  // Get project workflows
  async getProjectWorkflows(projectId) {
    try {
      const response = await apiClient.get(`/projects/${projectId}/workflows`);
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch project workflows:', error);
      return [];
    }
  },

  // Get project stats
  async getProjectStats(projectId) {
    try {
      const response = await apiClient.get(`/workflow/projects/${projectId}/stats`);
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch project stats:', error);
      return {};
    }
  },

  // Initialize GetApp project
  async initializeGetAppProject(projectId, config) {
    try {
      const response = await apiClient.post(`/workflow/projects/getapp/${projectId}/initialize`, config);
      return response;
    } catch (error) {
      console.error('Failed to initialize GetApp project:', error);
      throw error;
    }
  },

  // Get project status
  async getProjectStatus(projectId) {
    try {
      const response = await apiClient.get(`/projects/${projectId}/status`);
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch project status:', error);
      return { status: 'unknown' };
    }
  },

  // Get available project types
  async getProjectTypes() {
    try {
      const response = await apiClient.get('/projects/available/project-types');
      return response.data || response;
    } catch (error) {
      console.error('Failed to fetch project types:', error);
      return [];
    }
  },

  // Create new project
  async createProject(projectData) {
    try {
      const response = await apiClient.post('/projects', projectData);
      return response;
    } catch (error) {
      console.error('Failed to create project:', error);
      throw error;
    }
  }
}; 