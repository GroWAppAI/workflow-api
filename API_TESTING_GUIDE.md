# GetApp Workflow API Testing Guide

This guide provides comprehensive testing procedures for the GetApp Workflow API, including authentication flow validation and endpoint testing.

## 🚀 Quick Start

### Prerequisites
- Node.js and npm installed
- PostgreSQL database running
- Environment variables configured
- Server running on port 3000

### Running Tests

1. **Start the server:**
   ```bash
   npm run start:dev
   ```

2. **Run comprehensive API tests:**
   ```bash
   ./test-api-endpoints.sh
   ```

3. **Test authentication flow:**
   ```bash
   ./test-auth-flow.sh
   ```

4. **Test API with authentication:**
   ```bash
   ./test-api-with-auth.sh
   ```

## 📋 Test Categories

### 1. Basic API Endpoint Testing (`test-api-endpoints.sh`)

Tests all API endpoints for accessibility and proper HTTP status codes.

**Endpoints Tested:**
- ✅ API Documentation (Swagger)
- ✅ Health Checks (Workflow & Monitoring)
- ✅ Authentication Endpoints (Keycloak SSO)
- ✅ Public Endpoints (Project Types)
- ✅ Protected Endpoints (Templates, Admin)
- ✅ Webhook Endpoints
- ✅ N8N Integration
- ✅ Monitoring Endpoints
- ✅ Project Management
- ✅ Template Endpoints

### 2. Authentication Flow Testing (`test-auth-flow.sh`)

Validates the complete OAuth2/Keycloak authentication flow.

**Authentication Tests:**
- ✅ OAuth2/Keycloak integration
- ✅ JWT token validation
- ✅ Public vs Protected endpoint separation
- ✅ Session management
- ✅ CORS configuration
- ✅ Error handling
- ✅ Security headers
- ✅ Rate limiting (if implemented)

### 3. Comprehensive API Testing (`test-api-with-auth.sh`)

Tests all API endpoints with proper authentication validation.

**Comprehensive Tests:**
- ✅ All endpoint categories
- ✅ Authentication requirements
- ✅ HTTP status code validation
- ✅ Response format validation
- ✅ Error handling validation

## 🔧 Manual Testing Procedures

### 1. Authentication Flow Manual Testing

#### Step 1: Test Keycloak Login
```bash
curl -v http://localhost:3000/api/auth/keycloak/login
```
**Expected:** 302 redirect to Keycloak login page

#### Step 2: Test Callback Handling
```bash
curl -v http://localhost:3000/callback
```
**Expected:** 200 or 400 (depending on parameters)

#### Step 3: Test JWT Token Validation
```bash
# Test with invalid token
curl -H "Authorization: Bearer invalid-token" \
     http://localhost:3000/api/workflow/templates

# Test without token
curl http://localhost:3000/api/workflow/templates
```
**Expected:** 401 or 403 for both cases

### 2. Public vs Protected Endpoints

#### Public Endpoints (No Auth Required)
```bash
# Project types
curl http://localhost:3000/api/projects/available/project-types

# Health checks
curl http://localhost:3000/api/workflow/health
curl http://localhost:3000/api/api/monitoring/health
```

#### Protected Endpoints (Auth Required)
```bash
# Admin endpoints
curl http://localhost:3000/api/admin/workflow/policies

# Workflow templates
curl http://localhost:3000/api/workflow/templates

# Project management
curl http://localhost:3000/api/projects
```

### 3. API Documentation Testing

#### Swagger Documentation
```bash
curl http://localhost:3000/docs
```
**Expected:** 200 with Swagger UI

### 4. Health Check Testing

#### Workflow Health
```bash
curl http://localhost:3000/api/workflow/health
```
**Expected:** 200 with health status

#### Monitoring Health
```bash
curl http://localhost:3000/api/api/monitoring/health
```
**Expected:** 200 with monitoring status

### 5. Webhook Testing

#### Webhook Health Check
```bash
curl -X POST http://localhost:3000/api/api/webhooks/health-check \
     -H "Content-Type: application/json" \
     -d '{"test": true}'
```
**Expected:** 200 or 400

### 6. N8N Integration Testing

#### N8N Health Check
```bash
curl http://localhost:3000/api/workflow/n8n/health
```
**Expected:** 200 (if N8N is accessible) or 503 (if not)

## 🔍 Detailed Endpoint Testing

### Authentication Endpoints

| Endpoint | Method | Auth Required | Expected Status |
|----------|--------|---------------|-----------------|
| `/api/auth/keycloak/login` | GET | No | 302 (redirect) |
| `/callback` | GET | No | 200/400 |
| `/api/auth/logout` | POST | Yes | 200 |

### Public Endpoints

| Endpoint | Method | Auth Required | Expected Status |
|----------|--------|---------------|-----------------|
| `/api/projects/available/project-types` | GET | No | 200 |
| `/api/workflow/health` | GET | No | 200 |
| `/api/api/monitoring/health` | GET | No | 200 |
| `/docs` | GET | No | 200 |

### Protected Endpoints

| Endpoint | Method | Auth Required | Expected Status |
|----------|--------|---------------|-----------------|
| `/api/workflow/templates` | GET | Yes | 401/403 (no auth) |
| `/api/admin/workflow/policies` | GET | Yes | 401/403 (no auth) |
| `/api/projects` | GET | Yes | 401/403 (no auth) |
| `/api/api/monitoring/dashboard` | GET | Yes | 401/403 (no auth) |

### Webhook Endpoints

| Endpoint | Method | Auth Required | Expected Status |
|----------|--------|---------------|-----------------|
| `/api/api/webhooks/health-check` | POST | No | 200/400 |
| `/api/api/webhooks/validate` | POST | No | 200/400 |
| `/api/api/webhooks/history` | GET | Yes | 401/403 (no auth) |

### Execution Endpoints

| Endpoint | Method | Auth Required | Expected Status |
|----------|--------|---------------|-----------------|
| `/api/api/execution/:instanceId/start` | POST | Yes | 401/403 (no auth) |
| `/api/api/execution/:instanceId/status` | GET | Yes | 401/403 (no auth) |
| `/api/api/execution/:instanceId/cancel` | POST | Yes | 401/403 (no auth) |

## 🛠️ Troubleshooting

### Common Issues

#### 1. Server Not Running
```bash
# Check if server is running
curl http://localhost:3000

# Start server if not running
npm run start:dev
```

#### 2. Database Connection Issues
```bash
# Check PostgreSQL connection
psql -h localhost -U postgres -d workflow_db

# Verify environment variables
echo $POSTGRES_HOST
echo $POSTGRES_USER
echo $POSTGRES_DB
```

#### 3. Authentication Issues
```bash
# Check Keycloak configuration
echo $KEYCLOAK_URL
echo $KEYCLOAK_REALM
echo $KEYCLOAK_CLIENT_ID

# Test Keycloak connectivity
curl -v $KEYCLOAK_URL/realms/$KEYCLOAK_REALM/.well-known/openid_configuration
```

#### 4. N8N Integration Issues
```bash
# Check N8N configuration
echo $N8N_URL
echo $N8N_API_KEY

# Test N8N connectivity
curl -H "X-N8N-API-KEY: $N8N_API_KEY" $N8N_URL/health
```

### Debug Commands

#### Check Server Logs
```bash
# View server logs
npm run start:dev 2>&1 | tee server.log

# Monitor specific endpoints
tail -f server.log | grep "ERROR"
```

#### Test Specific Endpoints
```bash
# Test with verbose output
curl -v http://localhost:3000/api/workflow/health

# Test with headers
curl -H "Content-Type: application/json" \
     -H "Authorization: Bearer test-token" \
     http://localhost:3000/api/workflow/templates
```

## 📊 Test Results Interpretation

### Success Indicators
- ✅ All health checks return 200
- ✅ Public endpoints accessible without auth
- ✅ Protected endpoints return 401/403 without auth
- ✅ Authentication endpoints redirect properly
- ✅ Webhook endpoints respond correctly
- ✅ N8N integration endpoints accessible

### Failure Indicators
- ❌ Health checks return 500 or connection errors
- ❌ Public endpoints require authentication
- ❌ Protected endpoints accessible without auth
- ❌ Authentication endpoints return 404 or 500
- ❌ Webhook endpoints return 404 or 500
- ❌ N8N integration returns connection errors

## 🔒 Security Testing

### Authentication Security
- [ ] JWT tokens properly validated
- [ ] Invalid tokens rejected
- [ ] Expired tokens handled
- [ ] Missing tokens return 401/403

### Authorization Security
- [ ] Role-based access control working
- [ ] Admin endpoints properly protected
- [ ] User endpoints properly protected
- [ ] Public endpoints accessible

### CORS Security
- [ ] CORS headers properly set
- [ ] Preflight requests handled
- [ ] Cross-origin requests allowed for authorized domains

## 📈 Performance Testing

### Response Time Testing
```bash
# Test response times
time curl http://localhost:3000/api/workflow/health
time curl http://localhost:3000/api/api/monitoring/health
```

### Load Testing (Optional)
```bash
# Install Apache Bench if available
ab -n 100 -c 10 http://localhost:3000/api/workflow/health
```

## 🎯 Next Steps

After successful testing:

1. **Deploy to staging environment**
2. **Run integration tests**
3. **Perform security audit**
4. **Load testing**
5. **User acceptance testing**

## 📞 Support

For issues or questions:
1. Check server logs for error messages
2. Verify environment configuration
3. Test individual endpoints manually
4. Review authentication flow step by step
5. Contact development team with specific error details 