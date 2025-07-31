# 📋 SWAGGER YAML API DOCUMENTATION

## 🎯 **SWAGGER YAML FILE CREATED**

Your NestJS application's complete API documentation has been exported to YAML format.

### **📁 File Details**
- **File Name**: `swagger-api.yaml`
- **File Size**: 144KB (5,174 lines)
- **Format**: OpenAPI 3.0.0
- **Location**: `/Users/ronnytzur/getapp-workflows/swagger-api.yaml`

### **🔗 How to Access**

#### **Option 1: Direct File Access**
```bash
# View the complete YAML file
cat swagger-api.yaml

# View with syntax highlighting (if you have bat installed)
bat swagger-api.yaml

# Open in your preferred editor
code swagger-api.yaml
# or
vim swagger-api.yaml
```

#### **Option 2: Copy to Clipboard**
```bash
# Copy entire YAML to clipboard (macOS)
pbcopy < swagger-api.yaml

# Copy entire YAML to clipboard (Linux)
xclip -selection clipboard < swagger-api.yaml
```

#### **Option 3: Download/Share**
```bash
# Create a compressed version
gzip -c swagger-api.yaml > swagger-api.yaml.gz

# Create a backup
cp swagger-api.yaml swagger-api-backup.yaml
```

### **📊 API ENDPOINTS INCLUDED**

The YAML file contains documentation for **85+ API endpoints** across the following categories:

#### **🔐 Authentication Endpoints**
- `/api/auth/keycloak/login` - Keycloak SSO login
- `/api/auth/keycloak/logout` - Keycloak logout
- `/api/auth/callback` - OAuth callback
- `/api/auth/me` - Get current user
- `/api/auth/keycloak/refresh` - Token refresh

#### **📋 Admin Management**
- `/api/admin/workflow/policies` - Policy management
- `/api/admin/workflow/templates/roles` - Role templates
- `/api/admin/workflow/stats/organization` - Organization stats

#### **🏗️ Project Management**
- `/api/projects` - Project CRUD operations
- `/api/projects/:projectId/workflows` - Project workflows
- `/api/projects/available/project-types` - Available project types

#### **📋 Template Management**
- `/api/api/templates` - Template CRUD operations
- `/api/api/templates/validate` - Template validation
- `/api/api/templates/:id/activate` - Template activation

#### **🔄 Instance Management**
- `/api/api/instances` - Instance CRUD operations
- `/api/api/instances/bulk/start` - Bulk start instances
- `/api/api/instances/bulk/cancel` - Bulk cancel instances
- `/api/api/instances/monitoring/dashboard` - Monitoring dashboard

#### **📊 Audit & Logging**
- `/api/api/logs` - Audit logs
- `/api/api/logs/security/events` - Security events
- `/api/api/logs/performance/metrics` - Performance metrics
- `/api/api/logs/system/health` - System health

#### **🔗 Webhook Management**
- `/api/api/webhooks/validate` - Webhook validation
- `/api/api/webhooks/health-check` - Health checks
- `/api/api/webhooks/stats` - Webhook statistics

#### **⚡ Execution Control**
- `/api/api/execution/:instanceId/start` - Start execution
- `/api/api/execution/:instanceId/pause` - Pause execution
- `/api/api/execution/:instanceId/resume` - Resume execution
- `/api/api/execution/:instanceId/cancel` - Cancel execution

### **📋 YAML FILE STRUCTURE**

```yaml
openapi: 3.0.0
info:
  title: GetApp Workflow API
  description: Policy-driven workflow management system
  version: 1.0.0
servers:
  - url: http://localhost:3000
paths:
  # All API endpoints with detailed documentation
components:
  schemas:
    # All data models and DTOs
  securitySchemes:
    # Authentication schemes
tags:
  # API categories and descriptions
```

### **🎯 USAGE EXAMPLES**

#### **1. Import into Swagger UI**
```bash
# Start Swagger UI with your YAML
docker run -p 8080:8080 -e SWAGGER_JSON=/swagger-api.yaml -v $(pwd):/swagger swaggerapi/swagger-ui
```

#### **2. Import into Postman**
1. Open Postman
2. Go to Import
3. Select "Link" tab
4. Paste: `http://localhost:3000/docs-json`
5. Click Import

#### **3. Generate Client SDKs**
```bash
# Using OpenAPI Generator
openapi-generator generate -i swagger-api.yaml -g typescript-axios -o ./client-sdk
```

#### **4. API Testing**
```bash
# Test endpoints using curl with YAML as reference
curl -X GET http://localhost:3000/api/api/logs/system/health \
  -H "Content-Type: application/json"
```

### **🔧 CUSTOMIZATION OPTIONS**

#### **Update API Documentation**
```bash
# Regenerate YAML after code changes
curl -X GET http://localhost:3000/docs-json | python3 -c "import json, yaml, sys; data = json.load(sys.stdin); yaml.dump(data, open('swagger-api.yaml', 'w'), default_flow_style=False, sort_keys=False)"
```

#### **Filter Specific Endpoints**
```bash
# Extract only authentication endpoints
grep -A 50 "/api/auth" swagger-api.yaml > auth-endpoints.yaml
```

#### **Convert to Different Formats**
```bash
# Convert to JSON
python3 -c "import yaml, json; data = yaml.safe_load(open('swagger-api.yaml')); json.dump(data, open('swagger-api.json', 'w'), indent=2)"

# Convert to HTML
# Use tools like redoc-cli or swagger-codegen
```

### **📈 BENEFITS OF HAVING YAML**

1. **📋 Complete API Documentation** - All endpoints, parameters, and responses
2. **🔧 Code Generation** - Generate client SDKs in multiple languages
3. **🧪 Testing** - Use for automated API testing
4. **📚 Documentation** - Share with team members and stakeholders
5. **🔄 Version Control** - Track API changes over time
6. **🔗 Integration** - Import into tools like Postman, Insomnia, etc.

### **🚀 NEXT STEPS**

1. **Review the YAML file** to understand your complete API structure
2. **Share with your team** for API documentation
3. **Generate client SDKs** for frontend integration
4. **Set up automated testing** using the YAML as reference
5. **Version control** the YAML file alongside your code

The YAML file contains your complete API specification and can be used for documentation, testing, and code generation across your entire workflow management system. 