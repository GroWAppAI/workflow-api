// Template Service for Phase 1: Template Management Foundation
// Handles all template-related API operations

const API_BASE_URL = 'http://localhost:3000/api';

class TemplateService {
  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  // Helper method for API requests
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('TemplateService request failed:', error);
      throw error;
    }
  }

  // Template CRUD Operations
  async createTemplate(templateData) {
    return this.request('/api/templates', {
      method: 'POST',
      body: JSON.stringify(templateData),
    });
  }

  async getTemplates(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = `/api/templates${queryParams ? `?${queryParams}` : ''}`;
    return this.request(endpoint);
  }

  async getTemplate(id) {
    return this.request(`/api/templates/${id}`);
  }

  async updateTemplate(id, templateData) {
    return this.request(`/api/templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(templateData),
    });
  }

  async deleteTemplate(id) {
    return this.request(`/api/templates/${id}`, {
      method: 'DELETE',
    });
  }

  // Template Validation (Public endpoint)
  async validateTemplate(templateData) {
    return this.request('/api/templates/validate', {
      method: 'POST',
      body: JSON.stringify(templateData),
    });
  }

  // Device Type Templates (Public endpoint)
  async getTemplatesByDeviceType(deviceType) {
    return this.request(`/api/templates/device-types/${deviceType}`);
  }

  // Template Activation/Deactivation
  async activateTemplate(id) {
    return this.request(`/api/templates/${id}/activate`, {
      method: 'POST',
    });
  }

  async deactivateTemplate(id) {
    return this.request(`/api/templates/${id}/deactivate`, {
      method: 'POST',
    });
  }

  // Template Utilities
  generateTemplateId() {
    return `template-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  validateTemplateStructure(template) {
    const errors = [];

    if (!template.name || template.name.trim() === '') {
      errors.push('Template name is required');
    }

    if (!template.deviceType || template.deviceType.trim() === '') {
      errors.push('Device type is required');
    }

    if (!template.steps || !Array.isArray(template.steps) || template.steps.length === 0) {
      errors.push('At least one step is required');
    }

    template.steps?.forEach((step, index) => {
      if (!step.name || step.name.trim() === '') {
        errors.push(`Step ${index + 1}: Name is required`);
      }
      if (!step.role || step.role.trim() === '') {
        errors.push(`Step ${index + 1}: Role is required`);
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Mermaid Diagram Generation
  generateMermaidDiagram(template) {
    if (!template.steps || template.steps.length === 0) {
      return 'graph TD\n    A[No Steps] --> B[Add Steps]';
    }

    let mermaid = 'graph TD\n';
    
    template.steps.forEach((step, index) => {
      const nodeId = `step${index}`;
      const nextNodeId = index < template.steps.length - 1 ? `step${index + 1}` : 'end';
      
      mermaid += `    ${nodeId}[${step.name}<br/>Role: ${step.role}] --> ${nextNodeId}\n`;
    });

    mermaid += '    end[End]';
    
    return mermaid;
  }

  // Template Export/Import
  exportTemplate(template) {
    const exportData = {
      ...template,
      exportedAt: new Date().toISOString(),
      version: '1.0',
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${template.name.replace(/\s+/g, '-')}-template.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async importTemplate(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const template = JSON.parse(e.target.result);
          resolve(template);
        } catch (error) {
          reject(new Error('Invalid template file format'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  // Pre-built Templates
  getPreBuiltTemplates() {
    return [
      {
        id: 'approval-workflow',
        name: 'Approval Workflow',
        description: 'Standard approval process with manager review',
        deviceType: 'web-app',
        steps: [
          { name: 'Submit Request', role: 'user', order: 0, isRequired: true },
          { name: 'Manager Review', role: 'manager', order: 1, isRequired: true },
          { name: 'Final Approval', role: 'director', order: 2, isRequired: true },
        ],
      },
      {
        id: 'deployment-workflow',
        name: 'Deployment Workflow',
        description: 'Automated deployment process with testing',
        deviceType: 'microservice',
        steps: [
          { name: 'Code Review', role: 'developer', order: 0, isRequired: true },
          { name: 'QA Testing', role: 'qa-engineer', order: 1, isRequired: true },
          { name: 'Security Scan', role: 'security-engineer', order: 2, isRequired: true },
          { name: 'Deploy to Production', role: 'devops-engineer', order: 3, isRequired: true },
        ],
      },
      {
        id: 'onboarding-workflow',
        name: 'Employee Onboarding',
        description: 'Complete employee onboarding process',
        deviceType: 'web-app',
        steps: [
          { name: 'HR Setup', role: 'hr-manager', order: 0, isRequired: true },
          { name: 'IT Setup', role: 'it-admin', order: 1, isRequired: true },
          { name: 'Department Orientation', role: 'department-head', order: 2, isRequired: true },
          { name: 'Final Review', role: 'hr-manager', order: 3, isRequired: true },
        ],
      },
    ];
  }

  // Device Types
  getDeviceTypes() {
    return [
      { value: 'web-app', label: 'Web Application', description: 'Frontend web applications' },
      { value: 'microservice', label: 'Microservice', description: 'Backend microservices' },
      { value: 'mobile-app', label: 'Mobile Application', description: 'Mobile applications' },
      { value: 'desktop-app', label: 'Desktop Application', description: 'Desktop applications' },
      { value: 'api-service', label: 'API Service', description: 'REST API services' },
      { value: 'database', label: 'Database', description: 'Database systems' },
    ];
  }

  // Roles
  getAvailableRoles() {
    return [
      { value: 'user', label: 'User', description: 'Regular user' },
      { value: 'developer', label: 'Developer', description: 'Software developer' },
      { value: 'qa-engineer', label: 'QA Engineer', description: 'Quality assurance engineer' },
      { value: 'devops-engineer', label: 'DevOps Engineer', description: 'DevOps engineer' },
      { value: 'security-engineer', label: 'Security Engineer', description: 'Security specialist' },
      { value: 'manager', label: 'Manager', description: 'Team manager' },
      { value: 'director', label: 'Director', description: 'Department director' },
      { value: 'hr-manager', label: 'HR Manager', description: 'Human resources manager' },
      { value: 'it-admin', label: 'IT Admin', description: 'IT administrator' },
      { value: 'department-head', label: 'Department Head', description: 'Department leader' },
    ];
  }
}

// Export singleton instance
export const templateService = new TemplateService();
export default templateService; 