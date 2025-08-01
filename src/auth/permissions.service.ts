import { Injectable } from '@nestjs/common';
import { AuthContextService } from './auth-context.service';

export interface Permission {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  inherits?: string[];
  metadata?: Record<string, any>;
}

export interface Resource {
  type: string;
  id: string;
  owner?: string;
  organization?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class PermissionsService {
  private readonly roles: Map<string, Role> = new Map();
  private readonly resourcePermissions: Map<string, Set<string>> = new Map();

  constructor(private readonly authContext: AuthContextService) {
    this.initializeDefaultRoles();
  }

  /**
   * Initialize default roles with fine-grained permissions
   */
  private initializeDefaultRoles(): void {
    // System Administrator - Full access
    this.roles.set('system-admin', {
      id: 'system-admin',
      name: 'System Administrator',
      description: 'Full system access with administrative privileges',
      permissions: [
        { resource: '*', action: '*' }, // Wildcard permission
      ],
      metadata: {
        level: 'system',
        priority: 1,
        canManageRoles: true,
        canManageUsers: true,
        canManagePolicies: true,
      }
    });

    // Organization Administrator
    this.roles.set('org-admin', {
      id: 'org-admin',
      name: 'Organization Administrator',
      description: 'Organization-wide administrative access',
      permissions: [
        { resource: 'organization', action: '*' },
        { resource: 'project', action: '*' },
        { resource: 'workflow', action: '*' },
        { resource: 'template', action: '*' },
        { resource: 'user', action: '*' },
        { resource: 'role', action: '*' },
        { resource: 'audit', action: 'read' },
        { resource: 'monitoring', action: '*' },
      ],
      metadata: {
        level: 'organization',
        priority: 2,
        canManageRoles: true,
        canManageUsers: true,
        canManagePolicies: true,
      }
    });

    // Project Administrator
    this.roles.set('project-admin', {
      id: 'project-admin',
      name: 'Project Administrator',
      description: 'Project-level administrative access',
      permissions: [
        { resource: 'project', action: '*', conditions: { owner: '${user.id}' } },
        { resource: 'workflow', action: '*', conditions: { projectOwner: '${user.id}' } },
        { resource: 'template', action: '*', conditions: { projectOwner: '${user.id}' } },
        { resource: 'user', action: '*', conditions: { projectMember: true } },
        { resource: 'role', action: '*', conditions: { projectMember: true } },
        { resource: 'audit', action: 'read', conditions: { projectMember: true } },
        { resource: 'monitoring', action: 'read', conditions: { projectMember: true } },
      ],
      metadata: {
        level: 'project',
        priority: 3,
        canManageRoles: true,
        canManageUsers: true,
        canManagePolicies: true,
      }
    });

    // Developer Lead
    this.roles.set('dev-lead', {
      id: 'dev-lead',
      name: 'Development Lead',
      description: 'Lead developer with workflow execution privileges',
      permissions: [
        { resource: 'workflow', action: 'execute', conditions: { role: 'dev-lead' } },
        { resource: 'workflow', action: 'approve', conditions: { role: 'dev-lead' } },
        { resource: 'workflow', action: 'read', conditions: { projectMember: true } },
        { resource: 'template', action: 'read', conditions: { projectMember: true } },
        { resource: 'template', action: 'create', conditions: { role: 'dev-lead' } },
        { resource: 'template', action: 'update', conditions: { role: 'dev-lead' } },
        { resource: 'audit', action: 'read', conditions: { projectMember: true } },
        { resource: 'monitoring', action: 'read', conditions: { projectMember: true } },
      ],
      metadata: {
        level: 'project',
        priority: 4,
        canManageRoles: false,
        canManageUsers: false,
        canManagePolicies: false,
      }
    });

    // Developer
    this.roles.set('developer', {
      id: 'developer',
      name: 'Developer',
      description: 'Standard developer with limited workflow access',
      permissions: [
        { resource: 'workflow', action: 'execute', conditions: { role: 'developer' } },
        { resource: 'workflow', action: 'read', conditions: { projectMember: true } },
        { resource: 'template', action: 'read', conditions: { projectMember: true } },
        { resource: 'audit', action: 'read', conditions: { projectMember: true } },
        { resource: 'monitoring', action: 'read', conditions: { projectMember: true } },
      ],
      metadata: {
        level: 'project',
        priority: 5,
        canManageRoles: false,
        canManageUsers: false,
        canManagePolicies: false,
      }
    });

    // QA Lead
    this.roles.set('qa-lead', {
      id: 'qa-lead',
      name: 'QA Lead',
      description: 'QA lead with testing and approval privileges',
      permissions: [
        { resource: 'workflow', action: 'execute', conditions: { role: 'qa-lead' } },
        { resource: 'workflow', action: 'approve', conditions: { role: 'qa-lead' } },
        { resource: 'workflow', action: 'read', conditions: { projectMember: true } },
        { resource: 'template', action: 'read', conditions: { projectMember: true } },
        { resource: 'audit', action: 'read', conditions: { projectMember: true } },
        { resource: 'monitoring', action: 'read', conditions: { projectMember: true } },
      ],
      metadata: {
        level: 'project',
        priority: 4,
        canManageRoles: false,
        canManageUsers: false,
        canManagePolicies: false,
      }
    });

    // QA Tester
    this.roles.set('qa-tester', {
      id: 'qa-tester',
      name: 'QA Tester',
      description: 'QA tester with testing execution privileges',
      permissions: [
        { resource: 'workflow', action: 'execute', conditions: { role: 'qa-tester' } },
        { resource: 'workflow', action: 'read', conditions: { projectMember: true } },
        { resource: 'template', action: 'read', conditions: { projectMember: true } },
        { resource: 'audit', action: 'read', conditions: { projectMember: true } },
        { resource: 'monitoring', action: 'read', conditions: { projectMember: true } },
      ],
      metadata: {
        level: 'project',
        priority: 5,
        canManageRoles: false,
        canManageUsers: false,
        canManagePolicies: false,
      }
    });

    // Product Owner
    this.roles.set('product-owner', {
      id: 'product-owner',
      name: 'Product Owner',
      description: 'Product owner with business approval privileges',
      permissions: [
        { resource: 'workflow', action: 'approve', conditions: { role: 'product-owner' } },
        { resource: 'workflow', action: 'read', conditions: { projectMember: true } },
        { resource: 'template', action: 'read', conditions: { projectMember: true } },
        { resource: 'template', action: 'create', conditions: { role: 'product-owner' } },
        { resource: 'template', action: 'update', conditions: { role: 'product-owner' } },
        { resource: 'user', action: 'manage', conditions: { role: 'product-owner' } },
        { resource: 'role', action: 'manage', conditions: { role: 'product-owner' } },
        { resource: 'audit', action: 'read', conditions: { projectMember: true } },
        { resource: 'monitoring', action: 'read', conditions: { projectMember: true } },
      ],
      metadata: {
        level: 'project',
        priority: 3,
        canManageRoles: true,
        canManageUsers: true,
        canManagePolicies: true,
      }
    });

    // Viewer
    this.roles.set('viewer', {
      id: 'viewer',
      name: 'Viewer',
      description: 'Read-only access to project resources',
      permissions: [
        { resource: 'workflow', action: 'read', conditions: { projectMember: true } },
        { resource: 'template', action: 'read', conditions: { projectMember: true } },
        { resource: 'audit', action: 'read', conditions: { projectMember: true } },
        { resource: 'monitoring', action: 'read', conditions: { projectMember: true } },
      ],
      metadata: {
        level: 'project',
        priority: 6,
        canManageRoles: false,
        canManageUsers: false,
        canManagePolicies: false,
      }
    });
  }

  /**
   * Check if user has permission for a specific resource and action
   */
  async hasPermission(
    userId: string,
    resource: string,
    action: string,
    context?: Record<string, any>
  ): Promise<boolean> {
    const user = this.authContext.getCurrentUser();
    if (!user) return false;

    // System admin has all permissions
    if (user.roles?.includes('system-admin')) {
      return true;
    }

    // Check each role for permissions
    for (const role of user.roles || []) {
      const roleDef = this.roles.get(role);
      if (!roleDef) continue;

      // Check if role has the required permission
      const hasPermission = roleDef.permissions.some(permission => {
        // Check resource match (supports wildcards)
        const resourceMatch = permission.resource === '*' || 
                            permission.resource === resource ||
                            this.matchesResourcePattern(permission.resource, resource);

        // Check action match (supports wildcards)
        const actionMatch = permission.action === '*' || 
                           permission.action === action;

        if (!resourceMatch || !actionMatch) return false;

        // Check conditions if specified
        if (permission.conditions) {
          return this.evaluateConditions(permission.conditions, context, user);
        }

        return true;
      });

      if (hasPermission) return true;
    }

    return false;
  }

  /**
   * Check if user has any of the specified permissions
   */
  async hasAnyPermission(
    userId: string,
    permissions: Array<{ resource: string; action: string }>,
    context?: Record<string, any>
  ): Promise<boolean> {
    for (const permission of permissions) {
      if (await this.hasPermission(userId, permission.resource, permission.action, context)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Check if user has all of the specified permissions
   */
  async hasAllPermissions(
    userId: string,
    permissions: Array<{ resource: string; action: string }>,
    context?: Record<string, any>
  ): Promise<boolean> {
    for (const permission of permissions) {
      if (!(await this.hasPermission(userId, permission.resource, permission.action, context))) {
        return false;
      }
    }
    return true;
  }

  /**
   * Get all permissions for a user
   */
  async getUserPermissions(_userId: string, _context?: Record<string, any>): Promise<Permission[]> {
    const user = this.authContext.getCurrentUser();
    if (!user) return [];

    const permissions: Permission[] = [];

    for (const role of user.roles || []) {
      const roleDef = this.roles.get(role);
      if (!roleDef) continue;

      // Add all permissions from this role
      permissions.push(...roleDef.permissions);
    }

    return permissions;
  }

  /**
   * Get all roles for a user
   */
  async getUserRoles(_userId: string): Promise<Role[]> {
    const user = this.authContext.getCurrentUser();
    if (!user) return [];

    const roles: Role[] = [];

    for (const roleName of user.roles || []) {
      const roleDef = this.roles.get(roleName);
      if (roleDef) {
        roles.push(roleDef);
      }
    }

    return roles;
  }

  /**
   * Check if user can manage roles
   */
  async canManageRoles(userId: string): Promise<boolean> {
    const roles = await this.getUserRoles(userId);
    return roles.some(role => role.metadata?.canManageRoles === true);
  }

  /**
   * Check if user can manage users
   */
  async canManageUsers(userId: string): Promise<boolean> {
    const roles = await this.getUserRoles(userId);
    return roles.some(role => role.metadata?.canManageUsers === true);
  }

  /**
   * Check if user can manage policies
   */
  async canManagePolicies(userId: string): Promise<boolean> {
    const roles = await this.getUserRoles(userId);
    return roles.some(role => role.metadata?.canManagePolicies === true);
  }

  /**
   * Evaluate permission conditions
   */
  private evaluateConditions(
    conditions: Record<string, any>,
    context: Record<string, any> = {},
    user: any
  ): boolean {
    for (const [key, value] of Object.entries(conditions)) {
      switch (key) {
        case 'owner':
          if (value === '${user.id}' && context.owner !== user.sub) {
            return false;
          }
          break;
        case 'projectOwner':
          if (value === '${user.id}' && context.projectOwner !== user.sub) {
            return false;
          }
          break;
        case 'projectMember':
          if (value === true && !context.projectMember) {
            return false;
          }
          break;
        case 'role':
          if (value && !user.roles?.includes(value)) {
            return false;
          }
          break;
        case 'organization':
          if (value && context.organization !== value) {
            return false;
          }
          break;
      }
    }
    return true;
  }

  /**
   * Check if resource matches pattern (supports wildcards)
   */
  private matchesResourcePattern(pattern: string, resource: string): boolean {
    if (pattern === '*') return true;
    if (pattern === resource) return true;
    
    // Simple wildcard matching
    const patternParts = pattern.split(':');
    const resourceParts = resource.split(':');
    
    if (patternParts.length !== resourceParts.length) return false;
    
    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i] !== '*' && patternParts[i] !== resourceParts[i]) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Get all available roles
   */
  getAllRoles(): Role[] {
    return Array.from(this.roles.values());
  }

  /**
   * Get role by ID
   */
  getRole(roleId: string): Role | undefined {
    return this.roles.get(roleId);
  }

  /**
   * Add or update a role
   */
  setRole(role: Role): void {
    this.roles.set(role.id, role);
  }

  /**
   * Remove a role
   */
  removeRole(roleId: string): boolean {
    return this.roles.delete(roleId);
  }
} 