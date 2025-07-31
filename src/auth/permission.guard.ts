import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionsService } from './permissions.service';
import { AuthContextService } from './auth-context.service';

export const PERMISSIONS_KEY = 'permissions';
export const RESOURCE_KEY = 'resource';

export interface PermissionMetadata {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissionsService: PermissionsService,
    private readonly authContext: AuthContextService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permissions = this.reflector.getAllAndOverride<PermissionMetadata[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const resource = this.reflector.getAllAndOverride<string>(RESOURCE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If no permissions are required, allow access
    if (!permissions && !resource) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = this.authContext.getCurrentUser();

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    // Build context from request parameters
    const contextData = this.buildContextFromRequest(request, user);

    // Check specific permissions if provided
    if (permissions && permissions.length > 0) {
      for (const permission of permissions) {
        const hasPermission = await this.permissionsService.hasPermission(
          user.sub,
          permission.resource,
          permission.action,
          { ...contextData, ...permission.conditions }
        );

        if (hasPermission) {
          return true;
        }
      }

      throw new ForbiddenException('Insufficient permissions');
    }

    // Check resource-based permission if provided
    if (resource) {
      const action = this.getActionFromRequest(request);
      const hasPermission = await this.permissionsService.hasPermission(
        user.sub,
        resource,
        action,
        contextData
      );

      if (!hasPermission) {
        throw new ForbiddenException(`Access denied to ${resource}:${action}`);
      }
    }

    return true;
  }

  /**
   * Build context from request parameters
   */
  private buildContextFromRequest(request: any, user: any): Record<string, any> {
    const context: Record<string, any> = {
      userId: user.sub,
      userRoles: user.roles,
      method: request.method,
      path: request.path,
    };

    // Extract project context from URL parameters
    if (request.params?.projectId) {
      context.projectId = request.params.projectId;
      context.projectMember = true; // Simplified - could be enhanced to check actual membership
    }

    // Extract instance context
    if (request.params?.id) {
      context.instanceId = request.params.id;
    }

    // Extract template context
    if (request.params?.templateId) {
      context.templateId = request.params.templateId;
    }

    // Extract owner information from request body
    if (request.body?.createdBy) {
      context.owner = request.body.createdBy;
    }

    if (request.body?.projectOwner) {
      context.projectOwner = request.body.projectOwner;
    }

    // Extract organization context
    if (user.organization) {
      context.organization = user.organization;
    }

    return context;
  }

  /**
   * Determine action from HTTP method and path
   */
  private getActionFromRequest(request: any): string {
    const method = request.method;
    const path = request.path;

    // Map HTTP methods to actions
    const methodActionMap: Record<string, string> = {
      GET: 'read',
      POST: 'create',
      PUT: 'update',
      PATCH: 'update',
      DELETE: 'delete',
    };

    let action = methodActionMap[method] || 'read';

    // Special cases based on path
    if (path.includes('/start')) {
      action = 'execute';
    } else if (path.includes('/pause')) {
      action = 'execute';
    } else if (path.includes('/cancel')) {
      action = 'execute';
    } else if (path.includes('/approve')) {
      action = 'approve';
    } else if (path.includes('/trigger')) {
      action = 'execute';
    } else if (path.includes('/complete')) {
      action = 'execute';
    } else if (path.includes('/assign')) {
      action = 'manage';
    } else if (path.includes('/activate')) {
      action = 'update';
    } else if (path.includes('/deactivate')) {
      action = 'update';
    } else if (path.includes('/validate')) {
      action = 'read';
    }

    return action;
  }
}

/**
 * Decorator to require specific permissions
 */
export const RequirePermissions = (...permissions: PermissionMetadata[]) => {
  return (target: any, propertyKey?: string, descriptor?: PropertyDescriptor) => {
    Reflect.defineMetadata(PERMISSIONS_KEY, permissions, descriptor?.value || target);
    return descriptor;
  };
};

/**
 * Decorator to require resource-based permissions
 */
export const RequireResource = (resource: string) => {
  return (target: any, propertyKey?: string, descriptor?: PropertyDescriptor) => {
    Reflect.defineMetadata(RESOURCE_KEY, resource, descriptor?.value || target);
    return descriptor;
  };
};

/**
 * Common permission decorators
 */
export const RequireWorkflowRead = () => RequirePermissions({ resource: 'workflow', action: 'read' });
export const RequireWorkflowExecute = () => RequirePermissions({ resource: 'workflow', action: 'execute' });
export const RequireWorkflowApprove = () => RequirePermissions({ resource: 'workflow', action: 'approve' });
export const RequireWorkflowManage = () => RequirePermissions({ resource: 'workflow', action: '*' });

export const RequireTemplateRead = () => RequirePermissions({ resource: 'template', action: 'read' });
export const RequireTemplateCreate = () => RequirePermissions({ resource: 'template', action: 'create' });
export const RequireTemplateUpdate = () => RequirePermissions({ resource: 'template', action: 'update' });
export const RequireTemplateDelete = () => RequirePermissions({ resource: 'template', action: 'delete' });
export const RequireTemplateManage = () => RequirePermissions({ resource: 'template', action: '*' });

export const RequireProjectRead = () => RequirePermissions({ resource: 'project', action: 'read' });
export const RequireProjectCreate = () => RequirePermissions({ resource: 'project', action: 'create' });
export const RequireProjectUpdate = () => RequirePermissions({ resource: 'project', action: 'update' });
export const RequireProjectDelete = () => RequirePermissions({ resource: 'project', action: 'delete' });
export const RequireProjectManage = () => RequirePermissions({ resource: 'project', action: '*' });

export const RequireUserRead = () => RequirePermissions({ resource: 'user', action: 'read' });
export const RequireUserManage = () => RequirePermissions({ resource: 'user', action: 'manage' });

export const RequireRoleRead = () => RequirePermissions({ resource: 'role', action: 'read' });
export const RequireRoleManage = () => RequirePermissions({ resource: 'role', action: 'manage' });

export const RequireAuditRead = () => RequirePermissions({ resource: 'audit', action: 'read' });
export const RequireMonitoringRead = () => RequirePermissions({ resource: 'monitoring', action: 'read' });
export const RequireMonitoringManage = () => RequirePermissions({ resource: 'monitoring', action: '*' });

/**
 * Admin-only decorators
 */
export const RequireSystemAdmin = () => RequirePermissions({ resource: '*', action: '*' });
export const RequireOrgAdmin = () => RequirePermissions({ resource: 'organization', action: '*' });
export const RequireProjectAdmin = () => RequirePermissions({ 
  resource: 'project', 
  action: '*', 
  conditions: { owner: '${user.id}' } 
});

/**
 * Role-specific decorators
 */
export const RequireDevLead = () => RequirePermissions({ 
  resource: 'workflow', 
  action: 'execute', 
  conditions: { role: 'dev-lead' } 
});

export const RequireProductOwner = () => RequirePermissions({ 
  resource: 'workflow', 
  action: 'approve', 
  conditions: { role: 'product-owner' } 
});

export const RequireQALead = () => RequirePermissions({ 
  resource: 'workflow', 
  action: 'execute', 
  conditions: { role: 'qa-lead' } 
}); 