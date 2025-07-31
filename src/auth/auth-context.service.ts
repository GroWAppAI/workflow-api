import { Injectable, Scope, Inject } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Request } from 'express';
import { AuthUser } from './user.decorator';

@Injectable({ scope: Scope.REQUEST })
export class AuthContextService {
  constructor(@Inject(REQUEST) private readonly request: Request) {}

  /**
   * Get the current authenticated user
   * Falls back to system user if no authentication present
   */
  getCurrentUser(): AuthUser {
    const user = (this.request as any).user;
    
    if (user) {
      return {
        sub: user.sub,
        username: user.username || user.sub,
        email: user.email || `${user.sub}@getapp.internal`,
        roles: user.roles || ['user'],
        iss: user.iss,
        aud: user.aud,
        iat: user.iat,
        exp: user.exp,
        // GetApp SSO fields
        firstName: user.firstName || user.first_name,
        lastName: user.lastName || user.last_name,
        organization: user.organization,
        department: user.department,
        isActive: user.isActive ?? true,
      };
    }

    // Default system user for unauthenticated requests
    return {
      sub: 'system',
      username: 'system',
      email: 'system@getapp.internal',
      roles: ['system'],
      iss: 'getapp-internal',
      aud: 'workflow-api'
    };
  }

  /**
   * Get the current user ID (sub field)
   */
  getCurrentUserId(): string {
    return this.getCurrentUser().sub;
  }

  /**
   * Get the current username
   */
  getCurrentUsername(): string {
    return this.getCurrentUser().username || this.getCurrentUserId();
  }

  /**
   * Get the current user's full name
   */
  getCurrentUserFullName(): string {
    const user = this.getCurrentUser();
    if (user.firstName || user.lastName) {
      return `${user.firstName || ''} ${user.lastName || ''}`.trim();
    }
    return user.username || user.email || user.sub;
  }

  /**
   * Get the current user's email
   */
  getCurrentUserEmail(): string {
    return this.getCurrentUser().email || `${this.getCurrentUserId()}@getapp.internal`;
  }

  /**
   * Check if current user has a specific role
   */
  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user.roles?.includes(role) || false;
  }

  /**
   * Check if current user has any of the specified roles
   */
  hasAnyRole(roles: string[]): boolean {
    const user = this.getCurrentUser();
    return roles.some(role => user.roles?.includes(role)) || false;
  }

  /**
   * Check if current user has all of the specified roles
   */
  hasAllRoles(roles: string[]): boolean {
    const user = this.getCurrentUser();
    return roles.every(role => user.roles?.includes(role)) || false;
  }

  /**
   * Check if current user is system user
   */
  isSystemUser(): boolean {
    return this.getCurrentUserId() === 'system';
  }

  /**
   * Check if user is authenticated via GetApp SSO
   */
  isGetAppSSOUser(): boolean {
    const ssoProvider = (this.request as any).sso_provider;
    return ssoProvider === 'getapp';
  }

  /**
   * Get SSO provider information
   */
  getSSOProvider(): string {
    return (this.request as any).sso_provider || 'local';
  }

  /**
   * Get user's organization
   */
  getUserOrganization(): string | undefined {
    return this.getCurrentUser().organization;
  }

  /**
   * Get user's department
   */
  getUserDepartment(): string | undefined {
    return this.getCurrentUser().department;
  }

  /**
   * Check if user is active
   */
  isUserActive(): boolean {
    return this.getCurrentUser().isActive ?? true;
  }

  /**
   * Get GetApp SSO token if available
   */
  getGetAppToken(): string | undefined {
    return (this.request as any).getapp_token;
  }

  /**
   * Get user context for logging
   */
  getUserContext(): Record<string, any> {
    const user = this.getCurrentUser();
    return {
      userId: user.sub,
      username: user.username,
      email: user.email,
      roles: user.roles,
      organization: user.organization,
      department: user.department,
      ssoProvider: this.getSSOProvider(),
      isActive: user.isActive,
    };
  }
} 