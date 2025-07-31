# 🔐 Keycloak SSO Integration Guide

## Overview

This guide explains how to integrate the NestJS workflow application with **Keycloak SSO authentication**. The integration provides seamless single sign-on capabilities using OpenID Connect (OIDC) with PKCE security, while maintaining backward compatibility with local JWT tokens.

## 🚀 Features

- **OpenID Connect (OIDC)**: Industry-standard authentication protocol
- **PKCE Security**: Proof Key for Code Exchange for enhanced security
- **Token Management**: Automatic token exchange and refresh with Keycloak
- **Hybrid Authentication**: Supports both Keycloak SSO and local JWT tokens
- **Enhanced User Context**: Rich user information from Keycloak (roles, realm access, etc.)
- **Secure Session Management**: HTTPOnly cookies and secure token handling

## 📋 Prerequisites

Before integrating Keycloak SSO, ensure you have:

1. Access to Keycloak at `https://keycloak.getapp.sh`
2. Valid Keycloak client configuration in the `getapp` realm
3. Test credentials: `rony@example.com` / `rony123`
4. Proper redirect URI configured in Keycloak client settings

## ⚙️ Configuration

### Environment Variables

Add the following environment variables to your `.env` file:

```bash
# Keycloak SSO Configuration
KEYCLOAK_REALM=getapp
KEYCLOAK_BASE_URL=https://keycloak.getapp.sh
KEYCLOAK_CLIENT_ID=api
KEYCLOAK_CLIENT_SECRET=your-client-secret-if-confidential
KEYCLOAK_REDIRECT_URI=http://localhost:3000/auth/keycloak/callback
KEYCLOAK_SCOPES=openid,email,profile

# Existing JWT Configuration (still needed for fallback)
JWT_SECRET=your-super-secret-jwt-key-here
```

### Required Dependencies

The integration uses these dependencies:
- `axios` - For HTTP requests to Keycloak API
- `crypto` - For PKCE code generation (Node.js built-in)
- `@nestjs/jwt` - JWT token handling (already included)

## 🔧 API Endpoints

The integration provides these authentication endpoints:

### 1. Initiate SSO Login
```http
GET /auth/keycloak/login?redirect=http://your-app.com/dashboard
```
Redirects user to Keycloak OIDC authorization page with PKCE.

### 2. SSO Callback Handler
```http
GET /auth/keycloak/callback?code=AUTH_CODE&state=ENCODED_REDIRECT
```
Handles the callback from Keycloak OIDC, exchanges code for tokens using PKCE.

### 3. Get Current User
```http
GET /auth/me
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "user": {
    "sub": "user-123-uuid",
    "username": "rony",
    "email": "rony@example.com",
    "roles": ["user", "developer", "project-lead"],
    "firstName": "Rony",
    "lastName": "Example",
    "isActive": true,
    "iss": "keycloak-sso",
    "aud": "workflow-api"
  },
  "ssoProvider": "keycloak",
  "authenticated": true,
  "authMethod": "Keycloak SSO"
}
```

### 4. SSO Configuration
```http
GET /auth/keycloak/config
```
Returns public configuration for frontend integration.

**Response:**
```json
{
  "realm": "getapp",
  "baseUrl": "https://keycloak.getapp.sh", 
  "clientId": "api",
  "redirectUri": "http://localhost:3000/auth/keycloak/callback",
  "scopes": ["openid", "email", "profile"],
  "authUrl": "https://keycloak.getapp.sh/auth/realms/getapp/protocol/openid-connect/auth?...",
  "oidcConfigUrl": "https://keycloak.getapp.sh/auth/realms/getapp/.well-known/openid_configuration"
}
```

### 5. OIDC Discovery Document
```http
GET /auth/keycloak/oidc-config
```
Returns Keycloak's OpenID Connect discovery document.

### 6. Logout
```http
POST /auth/keycloak/logout
Authorization: Bearer YOUR_TOKEN
```

### 7. Token Refresh
```http
POST /auth/keycloak/refresh?refresh_token=REFRESH_TOKEN
```

## 🔐 Authentication Flow

### 1. **Frontend Login Initiation**
```javascript
// Redirect user to SSO login
window.location.href = '/auth/keycloak/login?redirect=' + 
  encodeURIComponent(window.location.href);
```

### 2. **User Authentication at Keycloak**
- User is redirected to: `https://keycloak.getapp.sh/auth/realms/getapp/protocol/openid-connect/auth`
- User enters credentials: `rony@example.com` / `rony123`
- Keycloak validates credentials and redirects back with authorization code

### 3. **PKCE Token Exchange**
- Application uses stored code verifier to exchange authorization code for tokens
- Retrieves user information from Keycloak userinfo endpoint
- Generates local JWT token with Keycloak user data

### 4. **Session Management**
```javascript
// Token is provided in URL after successful callback
const urlParams = new URLSearchParams(window.location.search);
const token = urlParams.get('token');

if (token) {
  // Store token for future requests
  localStorage.setItem('auth_token', token);
  
  // Set authorization header for API calls
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}
```

## 🛡️ Security Features

### PKCE (Proof Key for Code Exchange)
```typescript
// PKCE implementation in KeycloakSSOService
private generatePKCE(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  return { codeVerifier, codeChallenge };
}
```

### Token Validation
The system validates tokens in this order:
1. First tries Keycloak SSO token validation via userinfo endpoint
2. Falls back to local JWT validation if Keycloak fails
3. Provides detailed error information for debugging

### Secure Cookie Handling
```typescript
// Cookies are set with security flags
res.cookie('auth_token', localToken, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  maxAge: 3600000, // 1 hour
  sameSite: 'lax'
});

// Refresh token stored separately
res.cookie('refresh_token', tokenResponse.refresh_token, {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  maxAge: tokenResponse.refresh_expires_in * 1000,
  sameSite: 'lax'
});
```

### Role-Based Access Control
Enhanced RBAC with Keycloak roles:

```typescript
// Roles are extracted from multiple sources
const roles = [
  ...(keycloakUser.realm_access?.roles || []),
  ...(keycloakUser.roles || []),
  // Extract client-specific roles
  ...Object.values(keycloakUser.resource_access || {}).flatMap(resource => resource.roles || [])
].filter(role => !role.startsWith('default-roles-')); // Filter out default Keycloak roles

// Check roles in your application
authContext.hasRole('project-admin')
authContext.hasAnyRole(['developer', 'qa-lead'])
authContext.hasAllRoles(['developer', 'security-reviewer'])
```

## 🔗 Integration with Enhanced Project Owner Workflow

The Keycloak SSO integration works seamlessly with the Enhanced Project Owner Workflow:

### User Management
```typescript
// Users from Keycloak SSO are automatically mapped to project roles
const projectOwnerConfig = {
  users: [
    {
      userId: user.sub,           // From Keycloak (UUID)
      email: user.email,          // From Keycloak userinfo
      name: `${user.firstName} ${user.lastName}`,
      roles: ['project-admin'],
      deviceAssignments: [
        { type: 'web' },
        { type: 'mobile', platform: 'iOS' }
      ],
      active: user.isActive       // Based on email_verified
    }
  ]
};
```

### Automatic Role Mapping
```typescript
// Enhanced workflow can inherit roles from Keycloak
export const enhancedProjectWorkflow = {
  stages: [
    {
      id: 'define-users-and-roles',
      roles: ['product-owner'], // Maps to Keycloak realm roles
      metadata: {
        inheritFromSSO: true,
        roleMapping: {
          'realm-admin': 'project-admin',
          'developer': 'project-contributor', 
          'qa-lead': 'qa-reviewer',
          'product-owner': 'product-owner'
        }
      }
    }
  ]
};
```

## 🧪 Testing SSO Integration

### 1. **Test Login Flow**
```bash
# Start the application
npm run start:dev

# Navigate to login (will redirect to Keycloak)
curl -i "http://localhost:3000/auth/keycloak/login"
```

### 2. **Test with Provided Credentials**
Using the credentials: `rony@example.com` / `rony123`

1. Visit: `http://localhost:3000/auth/keycloak/login`
2. Should redirect to: `https://keycloak.getapp.sh/auth/realms/getapp/protocol/openid-connect/auth?...`
3. Login with Keycloak credentials
4. Should redirect back with token

### 3. **Test API Access**
```bash
# Get SSO configuration
curl "http://localhost:3000/auth/keycloak/config"

# Get user info (replace TOKEN with actual token)
curl -H "Authorization: Bearer TOKEN" \
  "http://localhost:3000/auth/me"

# Test workflow endpoints with SSO token  
curl -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"projectId": "sso-test", "projectType": "web-app-enhanced", "enableEnhancedWorkflows": true}' \
  "http://localhost:3000/api/workflow/projects/initialize-enhanced"
```

### 4. **Test OIDC Discovery**
```bash
# Get Keycloak OIDC configuration
curl "http://localhost:3000/auth/keycloak/oidc-config"

# Or directly from Keycloak
curl "https://keycloak.getapp.sh/auth/realms/getapp/.well-known/openid_configuration"
```

## 🚨 Troubleshooting

### Common Issues

#### 1. **SSO Redirect Loop**
```bash
# Check environment variables
echo $KEYCLOAK_CLIENT_ID
echo $KEYCLOAK_REDIRECT_URI

# Verify redirect URI matches Keycloak client configuration
```

#### 2. **PKCE Code Verifier Missing**
```
Error: "Invalid session state"
```
Solution: Ensure session middleware is configured properly in your NestJS app.

#### 3. **Token Validation Failed**
```bash
# Check Keycloak connectivity
curl -i "https://keycloak.getapp.sh/auth/realms/getapp/protocol/openid-connect/userinfo" \
  -H "Authorization: Bearer YOUR_KEYCLOAK_TOKEN"
```

#### 4. **Role Mapping Issues**
Check user roles in Keycloak:
```json
{
  "realm_access": {
    "roles": ["user", "developer"]
  },
  "resource_access": {
    "api": {
      "roles": ["project-admin"]
    }
  }
}
```

### Debug Logging
Enable detailed logging:
```bash
LOG_LEVEL=debug npm run start:dev
```

## 🔧 Frontend Integration Example

### React/JavaScript Integration
```javascript
// Keycloak SSO utility functions
class KeycloakSSO {
  constructor(config) {
    this.config = config;
  }

  // Initiate login
  login(redirectUrl) {
    const loginUrl = `/auth/keycloak/login?redirect=${encodeURIComponent(redirectUrl)}`;
    window.location.href = loginUrl;
  }

  // Handle callback
  handleCallback() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const error = params.get('error');

    if (error) {
      console.error('SSO Error:', error);
      return { success: false, error };
    }

    if (token) {
      localStorage.setItem('auth_token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      return { success: true, token };
    }

    return { success: false, error: 'No token received' };
  }

  // Get current user
  async getCurrentUser() {
    try {
      const response = await axios.get('/auth/me');
      return response.data;
    } catch (error) {
      console.error('Failed to get current user:', error);
      return null;
    }
  }

  // Logout
  async logout() {
    try {
      await axios.post('/auth/keycloak/logout');
      localStorage.removeItem('auth_token');
      delete axios.defaults.headers.common['Authorization'];
      
      // Optional: Redirect to Keycloak logout URL for complete logout
      const config = await axios.get('/auth/keycloak/config');
      const logoutUrl = `${config.data.baseUrl}/auth/realms/${config.data.realm}/protocol/openid-connect/logout`;
      window.location.href = logoutUrl;
      
      return true;
    } catch (error) {
      console.error('Logout failed:', error);
      return false;
    }
  }

  // Get SSO configuration
  async getConfig() {
    try {
      const response = await axios.get('/auth/keycloak/config');
      return response.data;
    } catch (error) {
      console.error('Failed to get SSO config:', error);
      return null;
    }
  }
}

// Usage example
const sso = new KeycloakSSO();

// Login button click
document.getElementById('login-btn').onclick = () => {
  sso.login('/dashboard');
};

// Handle callback on page load
if (window.location.pathname === '/auth/callback') {
  const result = sso.handleCallback();
  if (result.success) {
    window.location.href = '/dashboard';
  }
}

// Get user info
sso.getCurrentUser().then(userInfo => {
  if (userInfo?.user) {
    console.log('User:', userInfo.user);
    console.log('SSO Provider:', userInfo.ssoProvider); // "keycloak"
    console.log('Roles:', userInfo.user.roles);
  }
});
```

## 📊 Monitoring & Analytics

### Authentication Metrics
The integration logs detailed authentication events:

```typescript
// Example log entries
INFO [KeycloakSSOService] Generated Keycloak OIDC auth URL: https://keycloak.getapp.sh/auth/realms/getapp/protocol/openid-connect/auth?...
INFO [KeycloakSSOService] Successfully exchanged authorization code for token
INFO [KeycloakSSOService] Retrieved user info for: rony@example.com
INFO [GetAppSSOGuard] Authenticated user via Keycloak SSO: rony@example.com
INFO [AuthController] User rony@example.com logged out from Keycloak
```

### User Context Tracking
```typescript
// Track user context in workflow operations
const userContext = authContext.getUserContext();
logger.log('Workflow executed', {
  workflowId: 'enhanced-po-workflow',
  ssoProvider: 'keycloak',
  keycloakRealm: 'getapp',
  ...userContext
});
```

## 🎯 Next Steps

1. **Configure Keycloak Client**: Ensure your client is properly configured in Keycloak
2. **Update Environment**: Add Keycloak SSO configuration to your environment
3. **Test Integration**: Use provided test credentials (`rony@example.com` / `rony123`) to verify functionality
4. **Frontend Integration**: Implement SSO login flow in your frontend application
5. **Enhanced Workflows**: Leverage Keycloak user data in your enhanced project owner workflows
6. **Role Mapping**: Configure proper role mappings between Keycloak and your application

## 📞 Support

For Keycloak SSO specific issues:
- Check Keycloak configuration at [https://keycloak.getapp.sh](https://keycloak.getapp.sh)
- Verify client configuration in Keycloak admin console
- Review OIDC discovery document: `https://keycloak.getapp.sh/auth/realms/getapp/.well-known/openid_configuration`
- Review SSO integration logs for detailed error information

For workflow integration issues:
- Check enhanced project owner workflow configuration
- Verify user role mappings between Keycloak and application
- Review project policy inheritance settings

## 🔄 Migration from GetApp SSO

If migrating from the previous GetApp SSO implementation:

1. **Update Environment Variables**: Change from `GETAPP_SSO_*` to `KEYCLOAK_*`
2. **Update Frontend URLs**: Change from `/auth/getapp/*` to `/auth/keycloak/*`
3. **Update Role Mappings**: Keycloak roles may be different from previous implementation
4. **Test Thoroughly**: OIDC with PKCE has different security flow than basic OAuth2

The Keycloak SSO integration is now fully functional and ready to use with your enhanced project owner workflows! 🚀 