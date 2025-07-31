# 🎯 Policy Workflow System - Complete Demo Guide

## Overview

This policy workflow system allows you to define templates for different project types, with each project automatically getting role-based workflows like:
- `dev-workflow-on-project`
- `qa-workflow-on-project` 
- `product-owner-workflow-on-project`
- `product-owner-enhanced-workflow-on-project` **[NEW]**
- `deploy-workflow-on-project`

## 📋 Quick Start Examples

### 1. Create a Web App Project (All Role Workflows)

```bash
# Demo endpoint - creates a complete web app project
curl -X POST http://localhost:3000/api/workflow/projects/demo/web-app
```

**Expected Result:**
- ✅ `dev-workflow-on-project` - Auto-created
- ✅ `qa-workflow-on-project` - Auto-created  
- ✅ `product-owner-workflow-on-project` - Manual creation required
- ✅ `deploy-workflow-on-project` - Manual creation required

### 2. Create an Enhanced Web App Project **[NEW]**

```bash
# Demo endpoint - creates enhanced web app with product owner user/role/device management
curl -X POST http://localhost:3000/api/workflow/projects/initialize-enhanced \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "my-enhanced-web-app",
    "projectType": "web-app",
    "environment": "production",
    "enableEnhancedWorkflows": true,
    "versionTesting": true,
    "autoCreateWorkflows": true,
    "productOwnerConfig": {
      "version": "1.0.0",
      "users": [
        {
          "userId": "po-001",
          "email": "product-owner@company.com",
          "name": "Alice Johnson",
          "roles": ["project-admin"],
          "active": true
        },
        {
          "userId": "dev-001", 
          "email": "developer@company.com",
          "name": "Bob Smith",
          "roles": ["project-contributor"],
          "active": true
        }
      ],
      "deviceTargets": [
        { "type": "web", "platform": "chrome", "version": "latest" },
        { "type": "mobile", "platform": "iOS", "version": "17+" },
        { "type": "mobile", "platform": "Android", "version": "13+" }
      ],
      "testConfiguration": {
        "enabledTestTypes": ["user_role_tests", "device_compatibility_tests", "workflow_integration_tests", "end_to_end_tests"],
        "deviceCoverage": 95,
        "minSuccessRate": 98,
        "maxExecutionTime": 6
      }
    }
  }'
```

**Expected Result:**
- ✅ `dev-workflow-on-project` - Auto-created
- ✅ `qa-workflow-on-project` - Auto-created  
- ✅ `product-owner-enhanced-workflow-on-project` - Auto-created **[NEW]**
- ✅ `deploy-workflow-on-project` - Auto-created
- ✅ User/role/device configuration stored
- ✅ Cross-workflow connections established

### 3. Create a Microservice Project

```bash
# Demo endpoint - creates microservice with focused workflows
curl -X POST http://localhost:3000/api/workflow/projects/demo/microservice
```

**Expected Result:**
- ✅ `dev-workflow-on-project` - Auto-created
- ✅ `qa-workflow-on-project` - Auto-created
- ✅ `deploy-workflow-on-project` - Auto-created

### 4. Custom Project Initialization

```bash
curl -X POST http://localhost:3000/api/workflow/projects/initialize \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "my-awesome-project",
    "projectType": "web-app",
    "environment": "production",
    "autoCreateWorkflows": true,
    "customRoles": ["security-reviewer", "compliance-officer"]
  }'
```

## 🔍 Explore Your Project

### Get All Workflows for a Project

```bash
curl http://localhost:3000/api/workflow/projects/my-awesome-project/workflows
```

### Get Project Statistics

```bash
curl http://localhost:3000/api/workflow/projects/my-awesome-project/stats
```

**Example Response:**
```json
{
  "totalWorkflows": 4,
  "byCategory": {
    "dev-workflow-on-project": 1,
    "qa-workflow-on-project": 1,
    "product-owner-workflow-on-project": 1,
    "deploy-workflow-on-project": 1
  },
  "byStatus": {
    "active": 4
  },
  "lastActivity": "2024-01-15T10:30:00Z"
}
```

## 🚀 **Enhanced Product Owner Workflow Features** **[NEW]**

### Get Product Owner Configuration

```bash
curl http://localhost:3000/api/workflow/projects/my-enhanced-web-app/product-owner-config
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "version": "1.0.0",
    "projectType": "web-app-enhanced",
    "users": [
      {
        "userId": "po-001",
        "email": "product-owner@company.com", 
        "name": "Alice Johnson",
        "roles": ["project-admin"],
        "deviceAssignments": [
          { "type": "web" },
          { "type": "mobile", "platform": "iOS" }
        ],
        "active": true
      }
    ],
    "roles": [
      {
        "roleId": "project-admin",
        "roleName": "Project Administrator",
        "permissions": ["*"],
        "deviceAccess": [
          { "type": "web" },
          { "type": "mobile", "platform": "iOS" },
          { "type": "mobile", "platform": "Android" }
        ],
        "workflow_access": ["*"]
      }
    ],
    "deviceTargets": [
      { "type": "web", "platform": "chrome", "version": "latest" },
      { "type": "mobile", "platform": "iOS", "version": "17+" },
      { "type": "mobile", "platform": "Android", "version": "13+" }
    ],
    "workflowConnections": [
      {
        "targetWorkflowCategory": "dev-workflow-on-project",
        "triggerCondition": "version_approved",
        "priority": "high"
      },
      {
        "targetWorkflowCategory": "qa-workflow-on-project", 
        "triggerCondition": "dev_complete",
        "priority": "high"
      }
    ],
    "testConfiguration": {
      "enabledTestTypes": ["user_role_tests", "device_compatibility_tests"],
      "deviceCoverage": 95,
      "minSuccessRate": 98,
      "maxExecutionTime": 6
    }
  }
}
```

### Trigger Version Test **[NEW]**

```bash
curl -X POST http://localhost:3000/api/workflow/projects/my-enhanced-web-app/version/1.1.0/test \
  -H "Content-Type: application/json" \
  -d '{
    "testScope": "full",
    "targetDevices": ["web", "mobile-ios", "mobile-android"],
    "priority": "high"
  }'
```

This will:
1. **Initialize Version**: Set up version 1.1.0 for testing
2. **Inherit Policy**: Load project-specific policies and configurations
3. **Validate Users/Roles**: Check user permissions and role assignments
4. **Test Device Compatibility**: Run tests across all target devices
5. **Connect Workflows**: Trigger connected dev, QA, and deploy workflows
6. **Execute Tests**: Run comprehensive test suite (user roles, devices, integrations)
7. **Product Owner Review**: Present results for go/no-go decision
8. **Notify Teams**: Send results to all connected workflow teams

### Update Product Owner Configuration **[NEW]**

```bash
curl -X PUT http://localhost:3000/api/workflow/projects/my-enhanced-web-app/product-owner-config \
  -H "Content-Type: application/json" \
  -d '{
    "version": "1.1.0",
    "users": [
      {
        "userId": "qa-lead-001",
        "email": "qa-lead@company.com",
        "name": "Carol Wilson", 
        "roles": ["project-contributor"],
        "active": true
      }
    ],
    "deviceTargets": [
      { "type": "tablet", "platform": "iPad", "version": "17+" }
    ],
    "testConfiguration": {
      "enabledTestTypes": ["security_tests", "performance_tests"],
      "deviceCoverage": 100,
      "minSuccessRate": 99
    }
  }'
```

### Get Enhanced Project Status **[NEW]**

```bash
curl http://localhost:3000/api/workflow/projects/my-enhanced-web-app/enhanced-status
```

**Example Response:**
```json
{
  "success": true,
  "data": {
    "projectId": "my-enhanced-web-app",
    "hasEnhancedWorkflows": true,
    "productOwnerWorkflow": {
      "status": "active",
      "lastExecution": "2024-01-15T14:30:00Z",
      "configuredUsers": 3,
      "configuredRoles": 2,
      "targetDevices": 4,
      "connectedWorkflows": [
        "dev-workflow-on-project",
        "qa-workflow-on-project", 
        "deploy-workflow-on-project"
      ]
    },
    "connectedWorkflows": [
      {
        "category": "dev-workflow-on-project",
        "status": "active",
        "lastExecution": "2024-01-15T13:45:00Z"
      },
      {
        "category": "qa-workflow-on-project",
        "status": "active", 
        "lastExecution": "2024-01-15T14:00:00Z"
      }
    ],
    "recentVersionTests": []
  }
}
```

## 📚 Understanding the System

### Available Role Templates

```bash
curl http://localhost:3000/api/workflow/projects/templates/roles
```

This shows all available role-based workflow templates and their stages:

**Dev Workflow:** Code review → Approval → Tests → Deploy to Dev → Notify
**QA Workflow:** Assignment → Automated Tests → Manual Testing → Sign-off → Notify  
**Product Owner:** Review → Requirements Check → Demo → Go/No-Go → Notify
**Product Owner Enhanced:** Version Init → Policy Inherit → User/Role Config → Device Validation → Workflow Connect → Stakeholder Approval → Deploy Config → Trigger Workflows → Version Tests → Results Review → Notify **[NEW]**
**Deploy Workflow:** Pre-checks → Approval → Maintenance → Deploy → Validation → Sign-off → Notify

### Project Policies

```bash
# Get policy for web-app projects
curl http://localhost:3000/api/workflow/projects/policies/web-app

# Get policy for enhanced web-app projects [NEW]
curl http://localhost:3000/api/workflow/projects/policies/web-app-enhanced

# Get policy for microservice projects  
curl http://localhost:3000/api/workflow/projects/policies/microservice

# Get policy for enhanced microservice projects [NEW]
curl http://localhost:3000/api/workflow/projects/policies/microservice-enhanced
```

## 🎮 Interactive Testing in UI

1. **Start the services**: `./start-ui-test.sh`
2. **Open**: http://localhost:3001
3. **Navigate to**: "Advanced" tab
4. **Try these API calls**:

### Demo Enhanced Web App Project **[NEW]**:
```http
POST /api/workflow/projects/initialize-enhanced
{
  "projectId": "demo-enhanced-app",
  "projectType": "web-app",
  "enableEnhancedWorkflows": true,
  "versionTesting": true
}
```

### Check Created Workflows:
```http  
GET /api/workflow/projects/{PROJECT_ID}/workflows
```

### Get Product Owner Config **[NEW]**:
```http
GET /api/workflow/projects/{PROJECT_ID}/product-owner-config
```

### Trigger Version Test **[NEW]**:
```http
POST /api/workflow/projects/{PROJECT_ID}/version/1.0.0/test
{
  "testScope": "full",
  "priority": "high"
}
```

### Analyze a Specific Workflow:
```http
GET /api/workflow/analyze/{N8N_WORKFLOW_ID}
```

## 🏗️ Architecture Overview

```
Enhanced Project Policy System
│
├── 📋 ProjectPolicy Entity
│   ├── Project Type (e.g., "web-app-enhanced")
│   ├── Policy Definition (workflows to create)
│   ├── Enhanced Features Configuration **[NEW]**
│   └── Global Settings
│
├── 🎭 Role Templates
│   ├── dev-workflow-on-project
│   ├── qa-workflow-on-project  
│   ├── product-owner-workflow-on-project
│   ├── product-owner-enhanced-workflow-on-project **[NEW]**
│   └── deploy-workflow-on-project
│
├── 👥 User/Role/Device Management **[NEW]**
│   ├── User Assignments
│   ├── Role Definitions & Permissions
│   ├── Device Target Configuration
│   └── Cross-Workflow Access Control
│
├── 🔗 WorkflowMapping
│   ├── Links Project → Template → n8n Workflow
│   ├── Enhanced Configuration Storage **[NEW]**
│   └── Tracks execution history
│
├── 🧪 Version Testing Engine **[NEW]**
│   ├── Automated Version Test Execution
│   ├── Device Compatibility Testing
│   ├── User Role Validation Testing
│   └── Cross-Workflow Integration Testing
│
└── 🎯 n8n Workflows
    ├── Generated from templates with project context
    └── Enhanced with user/role/device context **[NEW]**
```

## 📊 What Each Role Workflow Does

### 🧑‍💻 Dev Workflow (`dev-workflow-on-project`)
- **Triggers**: Code push, Pull request created
- **Process**: Code review → Dev approval → Run tests → Deploy to dev → Notify team
- **Roles**: developer, dev-lead, senior-dev, ci-system

### 🧪 QA Workflow (`qa-workflow-on-project`)  
- **Triggers**: Dev deployment complete, QA requested
- **Process**: Assignment → Automated tests → Manual testing → QA sign-off → Notify
- **Roles**: qa-tester, qa-lead, qa-automation

### 👔 Product Owner Workflow (`product-owner-workflow-on-project`)
- **Triggers**: Feature complete, Release candidate
- **Process**: Review → Requirements validation → Stakeholder demo → Go/No-Go decision → Notify
- **Roles**: product-owner, stakeholder

### 🚀 **Enhanced Product Owner Workflow (`product-owner-enhanced-workflow-on-project`)** **[NEW]**
- **Triggers**: Version created, Release candidate, Version test required
- **Process**: Version Init → Policy Inherit → User/Role Config → Device Validation → Workflow Connect → Stakeholder Approval → Deploy Config → Trigger Workflows → Version Tests → Results Review → Notify
- **Roles**: product-owner, stakeholder, release-manager, security-reviewer
- **Special Features**:
  - 👥 **User Management**: Define and manage users across the project
  - 🎭 **Role Management**: Create custom roles with specific permissions
  - 📱 **Device Targeting**: Configure and test across multiple device types
  - 🔗 **Workflow Orchestration**: Connect and trigger other workflows
  - 🧪 **Version Testing**: Automated comprehensive testing for each version
  - 📊 **Cross-Workflow Analytics**: Monitor and analyze connected workflow performance

### 🚀 Deploy Workflow (`deploy-workflow-on-project`)
- **Triggers**: Release approved, Manual deploy, **PO Enhanced approved** **[NEW]**
- **Process**: Pre-checks → Approval → Maintenance window → Deploy → Validation → Sign-off → Notify
- **Roles**: deploy-lead, sre-lead, deploy-system

## 🔧 Customization Examples

### Create Custom Enhanced Project Policy **[NEW]**

You can create custom enhanced policies for your specific project types:

```typescript
// Add to project-role-templates.ts
export const customEnhancedProjectPolicy = {
  projectType: 'enterprise-saas-enhanced',
  version: 1,
  description: 'Enterprise SaaS with comprehensive user/role/device management',
  workflows: [
    {
      category: 'product-owner-enhanced-workflow-on-project',
      templateName: 'product-owner-enhanced',
      required: true,
      autoCreate: true,
      roles: ['product-owner', 'enterprise-admin', 'compliance-officer'],
      triggers: ['version-created', 'enterprise-audit-required'],
      metadata: {
        priority: 'critical',
        versionTrigger: true,
        inheritFromPolicy: true,
        managesUserRoles: true,
        managesDeviceTargets: true,
        enterpriseFeatures: {
          ssoIntegration: true,
          complianceReporting: true,
          multiTenantSupport: true,
          auditLogging: true
        }
      }
    },
    {
      category: 'security-review-workflow-on-project',
      templateName: 'security',
      required: true,
      autoCreate: true,
      roles: ['security-officer', 'compliance-reviewer'],
      triggers: ['po-enhanced-security-check', 'user-role-changes'],
    },
    // ... other workflows
  ],
  globalSettings: {
    securityLevel: 'enterprise',
    defaultApprovers: ['enterprise-admin', 'security-lead', 'compliance-officer'],
    notificationChannels: ['slack', 'email', 'pagerduty', 'compliance-dashboard'],
    enhancedFeatures: {
      userRoleManagement: true,
      deviceTargeting: true,
      crossWorkflowOrchestration: true,
      versionTestAutomation: true,
      enterpriseIntegrations: true,
      complianceAutomation: true
    }
  },
};
```

## 🎯 Real-World Usage Scenarios

### Scenario 1: Enterprise Application with Multi-Role Management **[NEW]**
```bash
# Create enterprise app with comprehensive role management
curl -X POST http://localhost:3000/api/workflow/projects/initialize-enhanced \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "enterprise-crm-app",
    "projectType": "web-app-enhanced", 
    "environment": "production",
    "enableEnhancedWorkflows": true,
    "versionTesting": true,
    "productOwnerConfig": {
      "users": [
        {
          "userId": "admin-001",
          "name": "Enterprise Admin",
          "roles": ["project-admin", "security-admin"],
          "deviceAssignments": [
            { "type": "web" },
            { "type": "mobile", "platform": "iOS" },
            { "type": "desktop", "platform": "Windows" }
          ]
        },
        {
          "userId": "sales-001", 
          "name": "Sales Manager",
          "roles": ["sales-role"],
          "deviceAssignments": [
            { "type": "web" },
            { "type": "mobile", "platform": "iOS" }
          ]
        }
      ],
      "roles": [
        {
          "roleId": "sales-role",
          "roleName": "Sales Team Member",
          "permissions": ["view_leads", "edit_leads", "view_reports"],
          "deviceAccess": [
            { "type": "web" },
            { "type": "mobile" }
          ],
          "workflow_access": ["dev-workflow-on-project"]
        }
      ],
      "testConfiguration": {
        "enabledTestTypes": ["user_role_tests", "security_tests", "compliance_tests"],
        "minSuccessRate": 99,
        "maxExecutionTime": 10
      }
    }
  }'
```

### Scenario 2: Mobile-First Application Version Testing **[NEW]**
```bash
# Create mobile app with extensive device testing
curl -X POST http://localhost:3000/api/workflow/projects/initialize-enhanced \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "mobile-banking-app",
    "projectType": "microservice-enhanced",
    "environment": "production", 
    "enableEnhancedWorkflows": true,
    "versionTesting": true,
    "productOwnerConfig": {
      "deviceTargets": [
        { "type": "mobile", "platform": "iOS", "version": "16+" },
        { "type": "mobile", "platform": "iOS", "version": "17+" },
        { "type": "mobile", "platform": "Android", "version": "12+" },
        { "type": "mobile", "platform": "Android", "version": "13+" },
        { "type": "mobile", "platform": "Android", "version": "14+" },
        { "type": "tablet", "platform": "iPad", "version": "17+" },
        { "type": "smartwatch", "platform": "watchOS", "version": "10+" }
      ],
      "testConfiguration": {
        "enabledTestTypes": [
          "device_compatibility_tests",
          "performance_tests",
          "security_tests",
          "accessibility_tests",
          "user_role_tests"
        ],
        "deviceCoverage": 100,
        "minSuccessRate": 99.5,
        "maxExecutionTime": 12
      }
    }
  }'

# Then trigger comprehensive version testing
curl -X POST http://localhost:3000/api/workflow/projects/mobile-banking-app/version/2.1.0/test \
  -H "Content-Type: application/json" \
  -d '{
    "testScope": "full",
    "targetDevices": ["mobile-ios-16", "mobile-ios-17", "mobile-android-12", "mobile-android-13", "mobile-android-14", "tablet-ipad", "smartwatch-watchos"],
    "priority": "critical"
  }'
```

### Scenario 3: Version Release with User Role Updates **[NEW]**
```bash
# Update user roles for new version
curl -X PUT http://localhost:3000/api/workflow/projects/enterprise-crm-app/product-owner-config \
  -H "Content-Type: application/json" \
  -d '{
    "version": "3.0.0",
    "users": [
      {
        "userId": "marketing-lead-001",
        "email": "marketing-lead@company.com",
        "name": "Sarah Johnson",
        "roles": ["marketing-role", "analytics-viewer"],
        "active": true
      }
    ],
    "roles": [
      {
        "roleId": "marketing-role",  
        "roleName": "Marketing Team Lead",
        "permissions": ["view_campaigns", "edit_campaigns", "view_analytics", "export_reports"],
        "deviceAccess": [
          { "type": "web" },
          { "type": "mobile", "platform": "iOS" },
          { "type": "tablet", "platform": "iPad" }
        ],
        "workflow_access": ["dev-workflow-on-project", "qa-workflow-on-project"]
      }
    ]
  }'

# Then trigger version test with the new configuration
curl -X POST http://localhost:3000/api/workflow/projects/enterprise-crm-app/version/3.0.0/test \
  -H "Content-Type: application/json" \
  -d '{
    "testScope": "regression",
    "priority": "high"
  }'
```

This enhanced system provides comprehensive project management capabilities with user/role/device administration, cross-workflow orchestration, and automated version testing - all managed through policy inheritance and the enhanced product owner workflow. 