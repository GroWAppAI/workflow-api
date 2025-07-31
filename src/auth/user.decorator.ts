import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthUser {
  sub: string;           // User ID
  username?: string;     // Username
  email?: string;        // User email
  roles?: string[];      // User roles
  iss?: string;          // Issuer
  aud?: string;          // Audience
  iat?: number;          // Issued at
  exp?: number;          // Expires at
  
  // GetApp SSO specific fields
  firstName?: string;    // First name
  lastName?: string;     // Last name
  organization?: string; // Organization
  department?: string;   // Department
  isActive?: boolean;    // Is user active
}

export const User = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext): AuthUser | any => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;
    
    // Return specific field if requested
    if (data) {
      return user?.[data];
    }
    
    // Return full user object with defaults
    return user || {
      sub: 'system',
      username: 'system',
      email: 'system@getapp.internal',
      roles: ['system'],
      iss: 'getapp-internal',
      aud: 'workflow-api'
    };
  },
); 