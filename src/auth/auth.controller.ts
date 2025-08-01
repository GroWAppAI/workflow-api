import { 
  Controller, 
  Get, 
  Post, 
  Query, 
  Res, 
  Req, 
  UseGuards, 
  HttpException, 
  HttpStatus,
  Logger,
  Session,
  Body
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { Response, Request } from 'express';
import { KeycloakSSOService } from './keycloak-sso.service';
import { GetAppApiService, GetAppCredentials } from './getapp-api.service';
import { GetAppSSOGuard } from './getapp-sso.guard';
import { Public } from './public.decorator';
import { User, AuthUser } from './user.decorator';

@Controller('auth')
@ApiTags('Authentication')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private keycloakSSOService: KeycloakSSOService,
    private getAppApiService: GetAppApiService,
  ) {}

  @Get('keycloak/login')
  @Public()
  @ApiOperation({ 
    summary: 'Initiate Keycloak SSO login',
    description: 'Redirects user to Keycloak OIDC authorization page'
  })
  @ApiQuery({ name: 'redirect', required: false, description: 'Redirect URL after successful login' })
  @ApiResponse({ status: 302, description: 'Redirect to Keycloak OIDC authorization page' })
  async keycloakLogin(
    @Query('redirect') redirectUrl?: string,
    @Res() res?: Response,
    @Session() session?: any
  ) {
    const state = redirectUrl ? Buffer.from(redirectUrl).toString('base64') : undefined;
    const { authUrl, codeVerifier } = this.keycloakSSOService.generateAuthUrl(state);
    
    // Store code verifier in session for PKCE
    if (session) {
      session.codeVerifier = codeVerifier;
    }
    
    this.logger.log(`Initiating Keycloak SSO login, redirect to: ${authUrl}`);
    
    if (res) {
      return res.redirect(authUrl);
    }
    
    return { authUrl, redirectUrl };
  }

  @Post('getapp/login')
  @Public()
  @ApiOperation({ 
    summary: 'Login with GetApp API credentials',
    description: 'Authenticate using GetApp username and password'
  })
  @ApiBody({
    description: 'GetApp credentials',
    schema: {
      type: 'object',
      required: ['username', 'password'],
      properties: {
        username: { type: 'string', example: 'rony@example.com' },
        password: { type: 'string', example: 'rony123' }
      }
    }
  })
  @ApiResponse({ status: 200, description: 'Successfully authenticated' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async getAppLogin(@Body() credentials: GetAppCredentials) {
    try {
      const tokens = await this.getAppApiService.login(credentials);
      
      this.logger.log(`Successfully authenticated GetApp user: ${credentials.username}`);
      
      return {
        success: true,
        ...tokens,
        authMethod: 'GetApp API',
        ssoProvider: 'getapp-api'
      };
    } catch (error) {
      this.logger.error('GetApp API authentication failed', error);
      throw new HttpException('Invalid credentials', HttpStatus.UNAUTHORIZED);
    }
  }

  @Get('callback')
  @Public()
  @ApiOperation({ 
    summary: 'Simple OAuth callback handler',
    description: 'Fallback callback handler for OAuth flows'
  })
  @ApiQuery({ name: 'code', required: true, description: 'Authorization code from OAuth provider' })
  @ApiQuery({ name: 'state', required: false, description: 'State parameter for redirect URL' })
  @ApiQuery({ name: 'error', required: false, description: 'Error from OAuth provider' })
  @ApiResponse({ status: 200, description: 'Successfully authenticated' })
  @ApiResponse({ status: 401, description: 'Authentication failed' })
  async simpleCallback(
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') _error?: string,
    @Res() res?: Response,
    @Session() session?: any
  ) {
    // Redirect to the proper callback endpoint
    const redirectUrl = `/api/auth/keycloak/callback?code=${code}&state=${state || ''}`;
    if (res) {
      return res.redirect(redirectUrl);
    }
    return { redirect: redirectUrl };
  }

  @Get('/callback')
  @Public()
  @ApiOperation({ 
    summary: 'Root-level OAuth callback handler',
    description: 'Root-level callback handler for OAuth flows'
  })
  @ApiQuery({ name: 'code', required: true, description: 'Authorization code from OAuth provider' })
  @ApiQuery({ name: 'state', required: false, description: 'State parameter for redirect URL' })
  @ApiQuery({ name: 'error', required: false, description: 'Error from OAuth provider' })
  @ApiResponse({ status: 200, description: 'Successfully authenticated' })
  @ApiResponse({ status: 401, description: 'Authentication failed' })
  async rootCallback(
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') _error?: string,
    @Res() res?: Response,
    @Session() session?: any
  ) {
    // Redirect to the proper callback endpoint
    const redirectUrl = `/api/auth/keycloak/callback?code=${code}&state=${state || ''}`;
    if (res) {
      return res.redirect(redirectUrl);
    }
    return { redirect: redirectUrl };
  }

  @Get('keycloak/callback')
  @Public()
  @ApiOperation({ 
    summary: 'Keycloak SSO callback handler',
    description: 'Handles the callback from Keycloak OIDC and exchanges code for tokens'
  })
  @ApiQuery({ name: 'code', required: true, description: 'Authorization code from Keycloak' })
  @ApiQuery({ name: 'state', required: false, description: 'State parameter for redirect URL' })
  @ApiQuery({ name: 'error', required: false, description: 'Error from Keycloak' })
  @ApiResponse({ status: 200, description: 'Successfully authenticated' })
  @ApiResponse({ status: 401, description: 'Authentication failed' })
  async keycloakCallback(
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') error?: string,
    @Res() res?: Response,
    @Session() session?: any
  ) {
    // Handle SSO errors
    if (error) {
      this.logger.error(`Keycloak SSO error: ${error}`);
      const redirectUrl = this.getRedirectUrlFromState(state);
      if (res) {
        return res.redirect(`${redirectUrl || '/'}?error=sso_error&message=${encodeURIComponent(error)}`);
      }
      throw new HttpException(error, HttpStatus.UNAUTHORIZED);
    }

    if (!code) {
      this.logger.error('No authorization code received from Keycloak');
      throw new HttpException('No authorization code received', HttpStatus.BAD_REQUEST);
    }

          // Get code verifier from session (PKCE)
      const codeVerifier = session?.codeVerifier;
      if (!codeVerifier) {
        this.logger.error('No code verifier found in session');
        throw new HttpException('Invalid session state', HttpStatus.BAD_REQUEST);
      }

      try {
        // Exchange code for tokens using PKCE
        const tokenResponse = await this.keycloakSSOService.exchangeCodeForToken(code, codeVerifier);
        
        // Get user info
        const userInfo = await this.keycloakSSOService.getUserInfo(tokenResponse.access_token);
        
        // Generate local JWT token
        const localToken = await this.keycloakSSOService.generateLocalToken(userInfo);
        
        this.logger.log(`Successfully authenticated user: ${userInfo.email || userInfo.preferred_username}`);
        
        // Clear session data
        if (session) {
          delete session.codeVerifier;
        }
      
      // Determine redirect URL
      const redirectUrl = this.getRedirectUrlFromState(state);
      
      if (res) {
        // Set cookie and redirect
        res.cookie('auth_token', localToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: 3600000, // 1 hour
          sameSite: 'lax'
        });
        
        // Store refresh token securely
        res.cookie('refresh_token', tokenResponse.refresh_token, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          maxAge: tokenResponse.refresh_expires_in * 1000,
          sameSite: 'lax'
        });
        
        const finalRedirectUrl = `${redirectUrl || '/'}?token=${localToken}&sso=success`;
        return res.redirect(finalRedirectUrl);
      }
      
      return {
        success: true,
        token: localToken,
        user: this.keycloakSSOService.mapToAuthUser(userInfo),
        expiresIn: tokenResponse.expires_in,
        refreshExpiresIn: tokenResponse.refresh_expires_in,
        ssoProvider: 'keycloak'
      };
      
    } catch (error) {
      this.logger.error('Keycloak SSO authentication failed', error);
      const redirectUrl = this.getRedirectUrlFromState(state);
      
      if (res) {
        return res.redirect(`${redirectUrl || '/'}?error=auth_failed&message=${encodeURIComponent('Authentication failed')}`);
      }
      
      throw new HttpException('Authentication failed', HttpStatus.UNAUTHORIZED);
    }
  }

  @Post('keycloak/logout')
  @UseGuards(GetAppSSOGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Logout from Keycloak SSO',
    description: 'Revokes Keycloak SSO token and clears local session'
  })
  @ApiResponse({ status: 200, description: 'Successfully logged out' })
  async keycloakLogout(
    @Req() req: Request,
    @Res() res?: Response,
    @User() user?: AuthUser
  ) {
    const _keycloakToken = (req as any).keycloak_token;
    const refreshToken = req.cookies?.refresh_token;
    
    if (refreshToken) {
      try {
        await this.keycloakSSOService.logout(refreshToken);
        this.logger.log(`User ${user?.email} logged out from Keycloak SSO`);
      } catch (error) {
        this.logger.warn('Failed to revoke Keycloak SSO token', error);
      }
    }
    
    if (res) {
      // Clear auth cookie
      res.clearCookie('auth_token');
      res.clearCookie('refresh_token');
      return res.json({ success: true, message: 'Logged out successfully' });
    }
    
    return { success: true, message: 'Logged out successfully' };
  }

  @Post('getapp/refresh')
  @Public()
  @ApiOperation({ 
    summary: 'Refresh GetApp API token',
    description: 'Refresh expired GetApp API access token using refresh token'
  })
  @ApiBody({
    description: 'Refresh token',
    schema: {
      type: 'object',
      required: ['refreshToken'],
      properties: {
        refreshToken: { type: 'string' }
      }
    }
  })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  async refreshGetAppToken(@Body() body: { refreshToken: string }) {
    if (!body.refreshToken) {
      throw new HttpException('Refresh token is required', HttpStatus.BAD_REQUEST);
    }

    try {
      const tokens = await this.getAppApiService.refreshToken(body.refreshToken);
      
      return {
        success: true,
        ...tokens,
        authMethod: 'GetApp API'
      };
    } catch (error) {
      this.logger.error('GetApp API token refresh failed', error);
      throw new HttpException('Failed to refresh token', HttpStatus.UNAUTHORIZED);
    }
  }

  @Get('me')
  @UseGuards(GetAppSSOGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Get current user information',
    description: 'Returns current authenticated user details'
  })
  @ApiResponse({ status: 200, description: 'Current user information' })
  async getCurrentUser(
    @User() user: AuthUser,
    @Req() req: Request
  ) {
    const ssoProvider = (req as any).sso_provider || 'local';
    
    return {
      user,
      ssoProvider,
      authenticated: true,
      authMethod: ssoProvider === 'keycloak' ? 'Keycloak SSO' : 'Local JWT'
    };
  }

  @Get('keycloak/config')
  @Public()
  @ApiOperation({ 
    summary: 'Get Keycloak SSO configuration',
    description: 'Returns public configuration for Keycloak OIDC integration'
  })
  @ApiResponse({ status: 200, description: 'Keycloak SSO public configuration' })
  async getKeycloakConfig() {
    return this.keycloakSSOService.getPublicConfig();
  }

  @Get('keycloak/oidc-config')
  @Public()
  @ApiOperation({ 
    summary: 'Get Keycloak OIDC discovery document',
    description: 'Returns Keycloak OpenID Connect discovery document'
  })
  @ApiResponse({ status: 200, description: 'OIDC discovery document' })
  async getOIDCConfig() {
    return this.keycloakSSOService.getOIDCConfiguration();
  }

  @Post('keycloak/refresh')
  @Public()
  @ApiOperation({ 
    summary: 'Refresh Keycloak SSO token',
    description: 'Refresh expired Keycloak SSO access token using refresh token'
  })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  async refreshKeycloakToken(
    @Query('refresh_token') refreshToken: string
  ) {
    if (!refreshToken) {
      throw new HttpException('Refresh token is required', HttpStatus.BAD_REQUEST);
    }

    try {
      const tokenResponse = await this.keycloakSSOService.refreshToken(refreshToken);
      const userInfo = await this.keycloakSSOService.getUserInfo(tokenResponse.access_token);
      const localToken = await this.keycloakSSOService.generateLocalToken(userInfo);
      
      return {
        success: true,
        token: localToken,
        expiresIn: tokenResponse.expires_in,
        user: this.keycloakSSOService.mapToAuthUser(userInfo)
      };
    } catch (error) {
      this.logger.error('Token refresh failed', error);
      throw new HttpException('Failed to refresh token', HttpStatus.UNAUTHORIZED);
    }
  }

  @Get('getapp/health')
  @Public()
  @ApiOperation({ 
    summary: 'Get GetApp API health status',
    description: 'Check if GetApp API is accessible'
  })
  @ApiResponse({ status: 200, description: 'GetApp API health status' })
  async getGetAppHealth() {
    return this.getAppApiService.getHealthStatus();
  }

  private getRedirectUrlFromState(state?: string): string | null {
    if (!state) return null;
    
    try {
      return Buffer.from(state, 'base64').toString('utf-8');
    } catch (error) {
      this.logger.warn('Failed to decode state parameter', error);
      return null;
    }
  }
} 