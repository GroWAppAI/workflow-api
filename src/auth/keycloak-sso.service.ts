import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import axios, { AxiosInstance } from 'axios';
import { AuthUser } from './user.decorator';
import * as crypto from 'crypto';

export interface KeycloakConfig {
  realm: string;
  baseUrl: string;
  clientId: string;
  clientSecret?: string;
  redirectUri: string;
  scopes: string[];
}

export interface KeycloakTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_in: number;
  scope: string;
  id_token?: string;
}

export interface KeycloakUserInfo {
  sub: string;
  email_verified: boolean;
  name: string;
  preferred_username: string;
  given_name: string;
  family_name: string;
  email: string;
  roles?: string[];
  realm_access?: {
    roles: string[];
  };
  resource_access?: Record<string, { roles: string[] }>;
}

@Injectable()
export class KeycloakSSOService {
  private readonly logger = new Logger(KeycloakSSOService.name);
  private readonly httpClient: AxiosInstance;
  private readonly config: KeycloakConfig;

  constructor(
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {
    this.config = {
      realm: this.configService.get<string>('KEYCLOAK_REALM', 'getapp'),
      baseUrl: this.configService.get<string>('KEYCLOAK_BASE_URL', 'https://keycloak.getapp.sh'),
      clientId: this.configService.get<string>('KEYCLOAK_CLIENT_ID', 'api'),
      clientSecret: this.configService.get<string>('KEYCLOAK_CLIENT_SECRET'),
      redirectUri: this.configService.get<string>('KEYCLOAK_REDIRECT_URI', 'http://localhost:3000/callback'),
      scopes: this.configService.get<string>('KEYCLOAK_SCOPES', 'openid,email,profile').split(','),
    };

    // Log the redirect URI being used for debugging
    this.logger.log(`Keycloak SSO configured with redirect URI: ${this.config.redirectUri}`);

    this.httpClient = axios.create({
      timeout: 10000,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
    });

    // Add response interceptor for error handling
    this.httpClient.interceptors.response.use(
      (response) => response,
      (error) => {
        this.logger.error(`Keycloak API Error: ${error.response?.status} ${error.response?.statusText}`, error.response?.data);
        
        // Handle redirect URI errors specifically
        if (error.response?.data?.error === 'invalid_request' && error.response?.data?.error_description?.includes('redirect_uri')) {
          this.logger.error('Redirect URI not configured in Keycloak. Please add the following redirect URI to your Keycloak client:');
          this.logger.error(`- ${this.config.redirectUri}`);
          this.logger.error('Alternative redirect URIs to try:');
          this.logger.error('- http://localhost:3000/api/auth/keycloak/callback');
          this.logger.error('- http://localhost:3000/auth/keycloak/callback');
          this.logger.error('- http://localhost:3000/callback');
        }
        
        return Promise.reject(error);
      }
    );

    // Validate required configuration
    if (!this.config.clientId) {
      this.logger.warn('Keycloak SSO configuration incomplete. SSO authentication will not work properly.');
    }
  }

  /**
   * Generate PKCE code verifier and challenge
   */
  private generatePKCE(): { codeVerifier: string; codeChallenge: string } {
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
    return { codeVerifier, codeChallenge };
  }

  /**
   * Generate Keycloak OIDC authorization URL with PKCE
   */
  generateAuthUrl(state?: string): { authUrl: string; codeVerifier: string } {
    const { codeVerifier, codeChallenge } = this.generatePKCE();
    
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      scope: this.config.scopes.join(' '),
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      ...(state && { state }),
    });

    const authUrl = `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/auth?${params}`;
    this.logger.log(`Generated Keycloak OIDC auth URL: ${authUrl}`);
    
    return { authUrl, codeVerifier };
  }

  /**
   * Exchange authorization code for tokens using PKCE
   */
  async exchangeCodeForToken(code: string, codeVerifier: string): Promise<KeycloakTokenResponse> {
    const tokenUrl = `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/token`;
    
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: this.config.clientId,
      code,
      redirect_uri: this.config.redirectUri,
      code_verifier: codeVerifier,
    });

    // Add client secret if available (for confidential clients)
    if (this.config.clientSecret) {
      params.append('client_secret', this.config.clientSecret);
    }

    try {
      const response = await this.httpClient.post(tokenUrl, params);
      this.logger.log('Successfully exchanged authorization code for token');
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to exchange authorization code for token', error);
      throw new HttpException('Failed to authenticate with Keycloak', HttpStatus.UNAUTHORIZED);
    }
  }

  /**
   * Get user information from Keycloak
   */
  async getUserInfo(accessToken: string): Promise<KeycloakUserInfo> {
    const userInfoUrl = `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/userinfo`;
    
    try {
      const response = await this.httpClient.get(userInfoUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      this.logger.log(`Retrieved user info for: ${response.data.email}`);
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to retrieve user info', error);
      throw new HttpException('Failed to retrieve user information', HttpStatus.UNAUTHORIZED);
    }
  }

  /**
   * Validate Keycloak access token
   */
  async validateToken(accessToken: string): Promise<KeycloakUserInfo | null> {
    try {
      return await this.getUserInfo(accessToken);
    } catch (error: any) {
      this.logger.debug('Keycloak token validation failed', error);
      return null;
    }
  }

  /**
   * Convert Keycloak user info to local AuthUser format
   */
  mapToAuthUser(keycloakUser: KeycloakUserInfo): AuthUser {
    // Extract roles from various sources
    const roles = [
      ...(keycloakUser.realm_access?.roles || []),
      ...(keycloakUser.roles || []),
      // Extract client-specific roles if needed
      ...Object.values(keycloakUser.resource_access || {}).flatMap(resource => resource.roles || [])
    ].filter(role => !role.startsWith('default-roles-')); // Filter out default Keycloak roles

    return {
      sub: keycloakUser.sub,
      username: keycloakUser.preferred_username,
      email: keycloakUser.email,
      roles: roles.length > 0 ? roles : ['user'],
      iss: 'keycloak-sso',
      aud: 'workflow-api',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour
      // Additional Keycloak-specific fields
      firstName: keycloakUser.given_name,
      lastName: keycloakUser.family_name,
      isActive: keycloakUser.email_verified,
    };
  }

  /**
   * Generate local JWT token from Keycloak user
   */
  async generateLocalToken(keycloakUser: KeycloakUserInfo): Promise<string> {
    const authUser = this.mapToAuthUser(keycloakUser);
    
    const payload = {
      sub: authUser.sub,
      username: authUser.username,
      email: authUser.email,
      roles: authUser.roles,
      iss: authUser.iss,
      aud: authUser.aud,
      // Additional metadata
      keycloak_user_id: keycloakUser.sub,
      preferred_username: keycloakUser.preferred_username,
      email_verified: keycloakUser.email_verified,
      sso_provider: 'keycloak',
    };

    return this.jwtService.signAsync(payload);
  }

  /**
   * Refresh Keycloak access token
   */
  async refreshToken(refreshToken: string): Promise<KeycloakTokenResponse> {
    const tokenUrl = `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/token`;
    
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: this.config.clientId,
      refresh_token: refreshToken,
    });

    // Add client secret if available
    if (this.config.clientSecret) {
      params.append('client_secret', this.config.clientSecret);
    }

    try {
      const response = await this.httpClient.post(tokenUrl, params);
      this.logger.log('Successfully refreshed Keycloak access token');
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to refresh token', error);
      throw new HttpException('Failed to refresh token', HttpStatus.UNAUTHORIZED);
    }
  }

  /**
   * Logout from Keycloak
   */
  async logout(refreshToken: string): Promise<void> {
    const logoutUrl = `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/logout`;
    
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      refresh_token: refreshToken,
    });

    if (this.config.clientSecret) {
      params.append('client_secret', this.config.clientSecret);
    }

    try {
      await this.httpClient.post(logoutUrl, params);
      this.logger.log('Successfully logged out from Keycloak');
    } catch (error: any) {
      this.logger.warn('Failed to logout from Keycloak (token may already be expired)', error);
      // Don't throw error as token might already be expired
    }
  }

  /**
   * Get Keycloak configuration (for frontend)
   */
  getPublicConfig() {
    const { authUrl } = this.generateAuthUrl();
    return {
      realm: this.config.realm,
      baseUrl: this.config.baseUrl,
      clientId: this.config.clientId,
      redirectUri: this.config.redirectUri,
      scopes: this.config.scopes,
      authUrl,
      oidcConfigUrl: `${this.config.baseUrl}/auth/realms/${this.config.realm}/.well-known/openid_configuration`,
    };
  }

  /**
   * Get OpenID Connect discovery document
   */
  async getOIDCConfiguration(): Promise<any> {
    const configUrl = `${this.config.baseUrl}/auth/realms/${this.config.realm}/.well-known/openid_configuration`;
    
    try {
      const response = await this.httpClient.get(configUrl);
      return response.data;
    } catch (error: any) {
      this.logger.error('Failed to retrieve OIDC configuration', error);
      
      // Return fallback configuration if OIDC discovery fails
      return {
        issuer: `${this.config.baseUrl}/auth/realms/${this.config.realm}`,
        authorization_endpoint: `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/auth`,
        token_endpoint: `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/token`,
        userinfo_endpoint: `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/userinfo`,
        end_session_endpoint: `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/logout`,
        jwks_uri: `${this.config.baseUrl}/auth/realms/${this.config.realm}/protocol/openid-connect/certs`,
        response_types_supported: ['code', 'token', 'id_token'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
        scopes_supported: ['openid', 'profile', 'email'],
        token_endpoint_auth_methods_supported: ['client_secret_basic', 'client_secret_post'],
        claims_supported: ['sub', 'iss', 'auth_time', 'name', 'given_name', 'family_name', 'preferred_username', 'email'],
        _fallback: true,
        _error: error.message
      };
    }
  }
} 