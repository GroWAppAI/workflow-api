import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { IS_PUBLIC_KEY } from './public.decorator';
import { KeycloakSSOService } from './keycloak-sso.service';

@Injectable()
export class GetAppSSOGuard implements CanActivate {
  private readonly logger = new Logger(GetAppSSOGuard.name);

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private reflector: Reflector,
    private keycloakSSOService: KeycloakSSOService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);
    
    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    // Try to validate as Keycloak SSO token first
    const keycloakUser = await this.validateKeycloakToken(token);
    if (keycloakUser) {
      const authUser = this.keycloakSSOService.mapToAuthUser(keycloakUser);
      request['user'] = authUser;
      request['sso_provider'] = 'keycloak';
      request['keycloak_token'] = token;
      this.logger.log(`Authenticated user via Keycloak SSO: ${authUser.email}`);
      return true;
    }

    // Fallback to local JWT validation
    try {
      const payload = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
      
      request['user'] = payload;
      request['sso_provider'] = payload.sso_provider || 'local';
      this.logger.log(`Authenticated user via local JWT: ${payload.email || payload.username}`);
      return true;
    } catch (jwtError) {
      this.logger.warn('Both Keycloak SSO and local JWT token validation failed');
      throw new UnauthorizedException('Invalid token');
    }
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }

  private async validateKeycloakToken(token: string): Promise<any | null> {
    try {
      return await this.keycloakSSOService.validateToken(token);
    } catch (error) {
      this.logger.debug('Keycloak SSO token validation failed', error);
      return null;
    }
  }
} 