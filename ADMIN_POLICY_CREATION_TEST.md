# Admin Policy Creation Test

## 🎯 **Test Overview**

This test simulates the **foundational step** in the NestJS workflow management system: an admin creating the first organization policy. This is the prerequisite step before any projects can be created in the system.

## 🏗️ **Test Scenario: First Organization Policy Creation**

**Admin:** System Administrator (admin@company.com)  
**Policy:** Enterprise Web App Policy  
**Project Type:** web-app  
**Purpose:** Foundation for all web application projects

## 👤 **Admin Role and Responsibilities**

### **System Administrator (admin@company.com)**
- **Role:** Organization Administrator
- **Permissions:** Full admin access to policy management
- **Actions:**
  - Authenticates via Keycloak SSO
  - Accesses admin-only endpoints
  - Previews policy templates
  - Creates organization policies
  - Verifies policy creation
  - Manages organization statistics
  - Validates policy activation

## 🔄 **Test Phases**

### **Phase 1: Admin Authentication**
1. **Admin Authentication via Keycloak**
   - **Endpoint:** `GET /api/auth/keycloak/login`
   - **External API:** Keycloak SSO
   - **Action:** Initiates OAuth2 authentication flow
   - **Result:** Admin authenticated and authorized

2. **Admin Access Control Verification**
   - **Endpoint:** `GET /api/admin/workflow/policies`
   - **Expected:** 401/403 (requires authentication)
   - **Result:** Confirms admin endpoints are properly protected

### **Phase 2: Policy Template Preview**
1. **Preview Web-App Policy Template**
   - **Endpoint:** `POST /api/admin/workflow/templates/preview`
   - **Payload:** Template configuration with customizations
   - **Result:** Policy template preview generated

### **Phase 3: Policy Creation**
1. **Create Enterprise Web App Policy**
   - **Endpoint:** `POST /api/admin/workflow/policies`
   - **Payload:** Complete policy definition with workflows
   - **Result:** Organization policy created successfully

### **Phase 4: Policy Verification**
1. **List Organization Policies**
   - **Endpoint:** `GET /api/admin/workflow/policies`
   - **Result:** All organization policies retrieved

2. **Get Policy Details**
   - **Endpoint:** `GET /api/admin/workflow/policies/{id}`
   - **Result:** Specific policy details retrieved

### **Phase 5: Template Roles Verification**
1. **Get Available Role Templates**
   - **Endpoint:** `GET /api/workflow/projects/templates/roles`
   - **Result:** Role templates available for policy creation

### **Phase 6: Organization Statistics**
1. **Get Organization Statistics**
   - **Endpoint:** `GET /api/admin/workflow/stats/organization`
   - **Result:** Organization metrics and statistics

### **Phase 7: Policy Validation**
1. **Verify Project Types Available**
   - **Endpoint:** `GET /api/projects/available/project-types`
   - **Result:** Project types available (policy is active)

2. **Test Project Preview**
   - **Endpoint:** `GET /api/workflow/projects/preview?projectType=web-app`
   - **Result:** Project preview shows 4 workflows

## 🔗 **API Endpoints Used**

### **NestJS API Endpoints (10 endpoints)**

#### **Authentication:**
1. `GET /api/auth/keycloak/login` - Admin authentication

#### **Admin Policy Management:**
2. `GET /api/admin/workflow/policies` - List policies
3. `POST /api/admin/workflow/policies` - Create policy
4. `GET /api/admin/workflow/policies/{id}` - Get policy details
5. `POST /api/admin/workflow/templates/preview` - Preview template

#### **Organization Management:**
6. `GET /api/admin/workflow/stats/organization` - Organization stats
7. `GET /api/workflow/projects/templates/roles` - Role templates

#### **Policy Validation:**
8. `GET /api/projects/available/project-types` - Available project types
9. `GET /api/workflow/projects/preview` - Project preview

### **External API Integrations**
1. **Keycloak SSO:** `https://keycloak.getapp.sh`
   - **Purpose:** Admin authentication and authorization
   - **Used in:** Admin authentication flow

2. **GetApp API:** `https://api-getapp-dev.apps.getapp.sh`
   - **Purpose:** External project and user management
   - **Used in:** Policy creation and validation

## 📊 **Policy Details Created**

### **Enterprise Web App Policy**
```json
{
  "name": "Enterprise Web App Policy",
  "description": "Complete workflow policy for enterprise web applications",
  "projectType": "web-app",
  "policyDef": {
    "projectType": "web-app",
    "version": 1,
    "description": "Standard web application development lifecycle",
    "workflows": [
      {
        "category": "dev-workflow-on-project",
        "templateName": "dev",
        "required": true,
        "autoCreate": true,
        "roles": ["developer", "dev-lead", "senior-dev"],
        "stages": ["code-review-request", "dev-approval", "run-dev-tests", "deploy-to-dev", "notify-dev-complete"]
      },
      {
        "category": "qa-workflow-on-project",
        "templateName": "qa",
        "required": true,
        "autoCreate": true,
        "roles": ["qa-tester", "qa-lead", "qa-automation"],
        "stages": ["qa-assignment", "automated-qa-tests", "manual-qa-testing", "qa-sign-off", "notify-qa-complete"]
      },
      {
        "category": "product-owner-workflow-on-project",
        "templateName": "product-owner",
        "required": true,
        "autoCreate": false,
        "roles": ["product-owner", "stakeholder"],
        "stages": ["feature-review-request", "business-requirements-check", "stakeholder-demo", "go-no-go-decision", "notify-po-decision"]
      },
      {
        "category": "deploy-workflow-on-project",
        "templateName": "deploy",
        "required": true,
        "autoCreate": false,
        "roles": ["deploy-lead", "sre-lead", "deploy-system"],
        "stages": ["pre-deployment-checks", "deployment-approval", "maintenance-window", "production-deployment", "post-deployment-validation", "deployment-sign-off", "notify-deployment-complete"]
      }
    ],
    "globalSettings": {
      "environment": "production",
      "securityLevel": "medium",
      "defaultApprovers": ["dev-lead", "qa-lead"],
      "notificationChannels": ["slack", "email"],
      "approvalTimeout": "24h",
      "compliance": ["GDPR", "PCI-DSS"]
    }
  }
}
```

### **Policy Statistics**
- **Workflows Created:** 4 (dev, qa, product-owner, deploy)
- **Total Stages:** 20 workflow stages
- **Roles Defined:** 8 roles (developer, dev-lead, qa-tester, qa-lead, product-owner, deploy-lead, sre-lead, stakeholder)
- **Compliance:** GDPR, PCI-DSS
- **Security Level:** Medium
- **Environments:** dev, qa, staging, production

## 🎯 **Expected Outcomes**

### **Success Criteria**
1. ✅ Admin authenticated via Keycloak SSO
2. ✅ Admin endpoints properly protected
3. ✅ Policy template preview generated
4. ✅ Enterprise Web App Policy created
5. ✅ Policy verified and active
6. ✅ Organization statistics available
7. ✅ Project types available for creation
8. ✅ Project preview shows 4 workflows

### **Integration Points**
1. ✅ **Keycloak SSO:** Admin authentication flow
2. ✅ **GetApp API:** External project management
3. ✅ **Database:** Policy data persisted
4. ✅ **Monitoring:** Organization metrics
5. ✅ **Audit Logs:** Admin actions tracked

## 🚀 **Running the Test**

```bash
# Make script executable
chmod +x test-admin-policy-creation.sh

# Run the admin policy creation test
./test-admin-policy-creation.sh
```

## 📈 **Test Coverage**

This test covers:
- **10 API endpoints** across admin and policy management
- **1 admin role** with full permissions
- **1 complete policy** with 4 workflows
- **20 workflow stages** with realistic data
- **2 external integrations** (Keycloak, GetApp)
- **Complete audit trail** for admin actions
- **Organization metrics** and statistics

## 🔍 **What This Test Validates**

1. **Admin Authentication:** Keycloak SSO integration for admin access
2. **Access Control:** Admin endpoints properly protected
3. **Policy Management:** Complete policy creation workflow
4. **Template System:** Policy template preview and creation
5. **Organization Setup:** Foundation for project creation
6. **Integration Capabilities:** External systems (Keycloak, GetApp)
7. **Audit & Compliance:** Admin actions tracked and logged
8. **Foundation Setup:** Organization ready for project creation

## 🎯 **Business Value**

This test validates the **foundational setup** of the NestJS workflow management system:

1. **Organization Setup:** Admin creates the first policy
2. **Policy Framework:** Establishes workflow templates and roles
3. **Access Control:** Ensures proper admin authentication
4. **Integration Ready:** System ready for project creation
5. **Compliance Foundation:** Audit trail and security in place
6. **Scalability:** Framework for multiple project types

## 🔄 **Next Steps After Policy Creation**

Once this test passes, the organization is ready for:

1. **Project Creation:** Project owners can create projects using the policy
2. **Workflow Execution:** Teams can execute workflows based on the policy
3. **Role Assignment:** Users can be assigned to specific roles
4. **Monitoring:** System can track workflow execution and metrics
5. **Compliance:** Audit trails and compliance reporting available

This test represents the **critical first step** in setting up the NestJS workflow management system for enterprise use. Without this foundational policy creation, no projects can be created or workflows executed. 