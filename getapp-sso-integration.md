# 🔐 GetApp SSO Integration Guide

## Overview

This guide explains how to integrate the NestJS workflow application with GetApp SSO authentication. The integration provides seamless single sign-on capabilities while maintaining backward compatibility with local JWT tokens.

## 🚀 Features

- **Single Sign-On (SSO)**: Users can authenticate using their GetApp credentials
- **Token Management**: Automatic token exchange and refresh
- **Hybrid Authentication**: Supports both GetApp SSO and local JWT tokens
- **Enhanced User Context**: Additional user information from GetApp (organization, department, etc.)
- **Secure Session Management**: HTTPOnly cookies and secure token handling

## 📋 Prerequisites

Before integrating GetApp SSO, ensure you have:

1. GetApp SSO client credentials (Client ID and Client Secret)
2. Access to GetApp API documentation at `https://api-getapp-dev.apps.getapp.sh/docs`
3. Proper redirect URI configured in GetApp SSO settings

## ⚙️ Configuration

### Environment Variables

Add the following environment variables to your `.env` file:

```bash
# GetApp SSO Configuration
GETAPP_SSO_CLIENT_ID=your-getapp-client-id
GETAPP_SSO_CLIENT_SECRET=your-getapp-client-secret
GETAPP_SSO_BASE_URL=https://api-getapp-dev.apps.getapp.sh
GETAPP_SSO_REDIRECT_URI=http://localhost:3000/auth/getapp/callback
GETAPP_SSO_SCOPES=profile,email,roles

# Existing JWT Configuration (still needed for fallback)
JWT_SECRET=your-super-secret-jwt-key-here
```

### Required Dependencies

The integration uses these additional dependencies:
- `axios` - For HTTP requests to GetApp API
- `@nestjs/jwt` - JWT token handling (already included)

Install if needed:
```bash
npm install axios
```

## 🔧 API Endpoints

The integration provides these authentication endpoints:

### 1. Initiate SSO Login
```http
GET /auth/getapp/login?redirect=http://your-app.com/dashboard
```
Redirects user to GetApp SSO authorization page.

### 2. SSO Callback Handler
```http
GET /auth/getapp/callback?code=AUTH_CODE&state=ENCODED_REDIRECT
```
Handles the callback from GetApp SSO, exchanges code for tokens.

### 3. Get Current User
```http
GET /auth/me
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "user": {
    "sub": "user-123",
    "username": "john.doe",
    "email": "john.doe@company.com",
    "roles": ["developer", "project-lead"],
    "firstName": "John",
    "lastName": "Doe",
    "organization": "Acme Corp",
    "department": "Engineering",
    "isActive": true
  },
  "ssoProvider": "getapp",
  "authenticated": true,
  "authMethod": "GetApp SSO"
}
```

### 4. SSO Configuration
```http
GET /auth/getapp/config
```
Returns public configuration for frontend integration.

### 5. Logout
```http
POST /auth/getapp/logout
Authorization: Bearer YOUR_TOKEN
```

### 6. Token Refresh
```http
POST /auth/getapp/refresh?refresh_token=REFRESH_TOKEN
```

## 🔐 Authentication Flow

### 1. **Frontend Login Initiation**
```javascript
// Redirect user to SSO login
window.location.href = '/auth/getapp/login?redirect=' + 
  encodeURIComponent(window.location.href);
```

### 2. **User Authentication at GetApp**
- User enters credentials: `rony@example.com` / `rony123`
- GetApp validates credentials and redirects back with authorization code

### 3. **Token Exchange**
- Application exchanges authorization code for access token
- Retrieves user profile from GetApp
- Generates local JWT token with GetApp user data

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

### Token Validation
The system validates tokens in this order:
1. First tries GetApp SSO token validation
2. Falls back to local JWT validation if GetApp fails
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
```

### RBAC Integration
Enhanced role-based access control with SSO:

```typescript
// Check specific role
authContext.hasRole('project-admin')

// Check multiple roles
authContext.hasAnyRole(['developer', 'qa-lead'])

// Check all roles required
authContext.hasAllRoles(['developer', 'security-reviewer'])

// Get organization/department
authContext.getUserOrganization() // "Acme Corp"
authContext.getUserDepartment()   // "Engineering"
```

## 🔗 Integration with Enhanced Project Owner Workflow

The GetApp SSO integration works seamlessly with the Enhanced Project Owner Workflow:

### User Management
```typescript
// Users from GetApp SSO are automatically mapped to project roles
const projectOwnerConfig = {
  users: [
    {
      userId: user.sub,           // From GetApp SSO
      email: user.email,          // From GetApp SSO  
      name: user.firstName + ' ' + user.lastName,
      roles: ['project-admin'],
      deviceAssignments: [
        { type: 'web' },
        { type: 'mobile', platform: 'iOS' }
      ],
      active: user.isActive
    }
  ]
};
```

### Automatic Role Mapping
```typescript
// Enhanced workflow can inherit roles from GetApp SSO
export const enhancedProjectWorkflow = {
  stages: [
    {
      id: 'define-users-and-roles',
      roles: ['product-owner'], // Maps to GetApp SSO roles
      metadata: {
        inheritFromSSO: true,
        roleMapping: {
          'getapp-product-owner': 'product-owner',
          'getapp-developer': 'project-contributor',
          'getapp-admin': 'project-admin'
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

# Navigate to login
curl -i "http://localhost:3000/auth/getapp/login"
# Should redirect to GetApp SSO page
```

### 2. **Test with Provided Credentials**
Using the credentials: `rony@example.com` / `rony123`

1. Visit: `http://localhost:3000/auth/getapp/login`
2. Login with GetApp credentials
3. Should redirect back with token

### 3. **Test API Access**
```bash
# Get user info (replace TOKEN with actual token)
curl -H "Authorization: Bearer TOKEN" \
  "http://localhost:3000/auth/me"

# Test workflow endpoints with SSO token  
curl -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"projectId": "sso-test", "projectType": "web-app-enhanced", "enableEnhancedWorkflows": true}' \
  "http://localhost:3000/api/workflow/projects/initialize-enhanced"
```

## 🚨 Troubleshooting

### Common Issues

#### 1. **SSO Redirect Loop**
```bash
# Check environment variables
echo $GETAPP_SSO_CLIENT_ID
echo $GETAPP_SSO_REDIRECT_URI

# Verify redirect URI matches GetApp SSO configuration
```

#### 2. **Token Validation Failed**
```bash
# Check GetApp API connectivity
curl -i "https://api-getapp-dev.apps.getapp.sh/api/v1/user/validate" \
  -H "Authorization: Bearer YOUR_GETAPP_TOKEN"
```

#### 3. **CORS Issues**
Add CORS configuration in main.ts:
```typescript
app.enableCors({
  origin: ['http://localhost:3001', 'https://api-getapp-dev.apps.getapp.sh'],
  credentials: true,
});
```

### Debug Logging
Enable detailed logging:
```bash
LOG_LEVEL=debug npm run start:dev
```

## 🔧 Frontend Integration Example

### React/JavaScript Integration
```javascript
// GetApp SSO utility functions
class GetAppSSO {
  constructor(config) {
    this.config = config;
  }

  // Initiate login
  login(redirectUrl) {
    const loginUrl = `/auth/getapp/login?redirect=${encodeURIComponent(redirectUrl)}`;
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
      await axios.post('/auth/getapp/logout');
      localStorage.removeItem('auth_token');
      delete axios.defaults.headers.common['Authorization'];
      return true;
    } catch (error) {
      console.error('Logout failed:', error);
      return false;
    }
  }
}

// Usage example
const sso = new GetAppSSO();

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
```

## 📊 Monitoring & Analytics

### Authentication Metrics
The integration logs detailed authentication events:

```typescript
// Example log entries
INFO [GetAppSSOService] Generated GetApp SSO auth URL: https://api-getapp-dev.apps.getapp.sh/oauth/authorize?...
INFO [GetAppSSOService] Successfully exchanged authorization code for token
INFO [GetAppSSOService] Retrieved user profile for: rony@example.com
INFO [GetAppSSOGuard] Authenticated user via GetApp SSO: rony@example.com
INFO [AuthController] User rony@example.com logged out from GetApp SSO
```

### User Context Tracking
```typescript
// Track user context in workflow operations
const userContext = authContext.getUserContext();
logger.log('Workflow executed', {
  workflowId: 'enhanced-po-workflow',
  ...userContext
});
```

## 🎯 Next Steps

1. **Configure GetApp SSO Client**: Set up your client credentials in GetApp console
2. **Update Environment**: Add GetApp SSO configuration to your environment
3. **Test Integration**: Use provided test credentials to verify functionality
4. **Frontend Integration**: Implement SSO login flow in your frontend application
5. **Enhanced Workflows**: Leverage SSO user data in your enhanced project owner workflows

## 📞 Support

For GetApp SSO specific issues:
- Check GetApp API documentation at [https://api-getapp-dev.apps.getapp.sh/docs](https://api-getapp-dev.apps.getapp.sh/docs)
- Verify client configuration in GetApp console
- Review SSO integration logs for detailed error information

For workflow integration issues:
- Check enhanced project owner workflow configuration
- Verify user role mappings
- Review project policy inheritance settings

The SSO integration is now fully functional and ready to use with your enhanced project owner workflows! 🚀 