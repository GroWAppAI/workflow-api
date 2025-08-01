import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import axios, { AxiosInstance } from 'axios';
import { AuthUser } from './user.decorator';

export interface GetAppSSOConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
  redirectUri: string;
  scopes: string[];
}

export interface GetAppTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
}

export interface GetAppUserProfile {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  roles: string[];
  organization?: string;
  department?: string;
  is_active: boolean;
}

@Injectable()
export class GetAppSSOService {
  private readonly logger = new Logger(GetAppSSOService.name);
  private readonly httpClient: AxiosInstance;
  private readonly config: GetAppSSOConfig;

  constructor(
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {
    this.config = {
      clientId: this.configService.get<string>('GETAPP_SSO_CLIENT_ID') || '',
      clientSecret: this.configService.get<string>('GETAPP_SSO_CLIENT_SECRET') || '',
      baseUrl: this.configService.get<string>('GETAPP_SSO_BASE_URL', 'https://api-getapp-dev.apps.getapp.sh'),
      redirectUri: this.configService.get<string>('GETAPP_SSO_REDIRECT_URI', 'http://localhost:3000/auth/getapp/callback'),
      scopes: this.configService.get<string>('GETAPP_SSO_SCOPES', 'profile,email,roles').split(','),
    };

    // Validate required configuration
    if (!this.config.clientId || !this.config.clientSecret) {
      this.logger.warn('GetApp SSO configuration incomplete. SSO authentication will not work properly.');
    }

    this.httpClient = axios.create({
      baseURL: this.config.baseUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    // Add response interceptor for error handling
    this.httpClient.interceptors.response.use(
      (response) => response,
      (error) => {
        this.logger.error(`GetApp SSO API Error: ${error.response?.status} ${error.response?.statusText}`, error.response?.data);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Generate GetApp SSO authorization URL
   */
  generateAuthUrl(state?: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      scope: this.config.scopes.join(' '),
      ...(state && { state }),
    });

    const authUrl = `${this.config.baseUrl}/oauth/authorize?${params}`;
    this.logger.log(`Generated GetApp SSO auth URL: ${authUrl}`);
    return authUrl;
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string, _state?: string): Promise<GetAppTokenResponse> {
    try {
      const response = await this.httpClient.post('/oauth/token', {
        grant_type: 'authorization_code',
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        code,
        redirect_uri: this.config.redirectUri,
      });

      this.logger.log('Successfully exchanged authorization code for token');
      return response.data;
    } catch (error) {
      this.logger.error('Failed to exchange authorization code for token', error);
      throw new HttpException('Failed to authenticate with GetApp SSO', HttpStatus.UNAUTHORIZED);
    }
  }

  /**
   * Get user profile from GetApp SSO
   */
  async getUserProfile(accessToken: string): Promise<GetAppUserProfile> {
    try {
      const response = await this.httpClient.get('/api/v1/user/profile', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Retrieved user profile for: ${response.data.email}`);
      return response.data;
    } catch (error) {
      this.logger.error('Failed to retrieve user profile', error);
      throw new HttpException('Failed to retrieve user profile', HttpStatus.UNAUTHORIZED);
    }
  }

  /**
   * Validate GetApp SSO token
   */
  async validateToken(accessToken: string): Promise<GetAppUserProfile | null> {
    try {
      const response = await this.httpClient.get('/api/v1/user/validate', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      return response.data;
    } catch (error) {
      this.logger.warn('Token validation failed', error);
      return null;
    }
  }

  /**
   * Convert GetApp user profile to local AuthUser format
   */
  mapToAuthUser(getAppUser: GetAppUserProfile): AuthUser {
    return {
      sub: getAppUser.id,
      username: getAppUser.username,
      email: getAppUser.email,
      roles: getAppUser.roles || ['user'],
      iss: 'getapp-sso',
      aud: 'workflow-api',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour
      // Additional GetApp-specific fields
      firstName: getAppUser.first_name,
      lastName: getAppUser.last_name,
      organization: getAppUser.organization,
      department: getAppUser.department,
      isActive: getAppUser.is_active,
    };
  }

  /**
   * Generate local JWT token from GetApp user
   */
  async generateLocalToken(getAppUser: GetAppUserProfile): Promise<string> {
    const authUser = this.mapToAuthUser(getAppUser);
    
    const payload = {
      sub: authUser.sub,
      username: authUser.username,
      email: authUser.email,
      roles: authUser.roles,
      iss: authUser.iss,
      aud: authUser.aud,
      // Additional metadata
      getapp_user_id: getAppUser.id,
      organization: getAppUser.organization,
      department: getAppUser.department,
      sso_provider: 'getapp',
    };

    return this.jwtService.signAsync(payload);
  }

  /**
   * Refresh GetApp access token
   */
  async refreshToken(refreshToken: string): Promise<GetAppTokenResponse> {
    try {
      const response = await this.httpClient.post('/oauth/token', {
        grant_type: 'refresh_token',
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
        refresh_token: refreshToken,
      });

      this.logger.log('Successfully refreshed GetApp access token');
      return response.data;
    } catch (error) {
      this.logger.error('Failed to refresh token', error);
      throw new HttpException('Failed to refresh token', HttpStatus.UNAUTHORIZED);
    }
  }

  /**
   * Logout from GetApp SSO
   */
  async logout(accessToken: string): Promise<void> {
    try {
      await this.httpClient.post('/oauth/revoke', {
        token: accessToken,
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
      });

      this.logger.log('Successfully logged out from GetApp SSO');
    } catch (error) {
      this.logger.warn('Failed to revoke GetApp token (may already be expired)', error);
      // Don't throw error as token might already be expired
    }
  }

  /**
   * Get GetApp SSO configuration (for frontend)
   */
  getPublicConfig() {
    return {
      clientId: this.config.clientId,
      baseUrl: this.config.baseUrl,
      redirectUri: this.config.redirectUri,
      scopes: this.config.scopes,
      authUrl: this.generateAuthUrl(),
    };
  }
} 