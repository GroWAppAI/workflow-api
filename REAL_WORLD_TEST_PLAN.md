# Real-World Web Application Deployment Test Plan

## 🎯 **Test Overview**

This test simulates a complete enterprise web application deployment scenario using the NestJS workflow management system. It covers all roles, workflows, and integrations in a realistic business context.

## 🏗️ **Test Scenario: E-commerce Web Application Deployment**

**Project:** E-commerce Web Application  
**Project ID:** `ecommerce-web-app-2025`  
**Project Type:** `web-app`  
**Environment:** `production`  
**Feature:** Payment Gateway Integration

## 👥 **Roles and Responsibilities**

### 1. **Project Owner (Mike Wilson)**
- **Email:** mike@company.com
- **Actions:**
  - Creates project with web-app policy
  - Reviews feature requirements
  - Conducts stakeholder demo
  - Makes Go/No-Go decision

### 2. **Development Team (John Smith)**
- **Email:** john@company.com
- **Role:** Dev Lead
- **Actions:**
  - Starts development workflow
  - Requests code review
  - Runs development tests
  - Deploys to dev environment

### 3. **QA Team (Sarah Johnson)**
- **Email:** sarah@company.com
- **Role:** QA Lead
- **Actions:**
  - Assigned QA testing
  - Runs automated tests
  - Conducts manual testing
  - Provides QA sign-off

### 4. **DevOps Team (Alex Brown)**
- **Email:** alex@company.com
- **Role:** Deploy Lead
- **Actions:**
  - Runs pre-deployment checks
  - Approves deployment
  - Deploys to production
  - Validates deployment
  - Signs off deployment

## 🔄 **Workflow Phases**

### **Phase 1: Project Creation**
1. **Project Owner Authentication**
   - **Endpoint:** `GET /api/auth/keycloak/login`
   - **External API:** Keycloak SSO
   - **Action:** Initiates OAuth2 flow

2. **Project Creation**
   - **Endpoint:** `POST /api/projects`
   - **Payload:** Project configuration with team members
   - **Result:** Creates project with web-app policy

3. **Workflow Verification**
   - **Endpoint:** `GET /api/projects/{id}/workflows`
   - **Expected:** 4 workflows created (dev, qa, product-owner, deploy)

### **Phase 2: Development Workflow**
1. **Dev Workflow Start**
   - **Endpoint:** `POST /api/projects/{id}/workflows/manual`
   - **Payload:** Development workflow configuration
   - **Result:** Initiates development workflow

2. **Code Review Request**
   - **Endpoint:** `POST /api/execution/steps/code-review-request/execute`
   - **Payload:** Pull request details
   - **Result:** Code review step started

3. **Dev Approval**
   - **Endpoint:** `POST /api/execution/steps/dev-approval/execute`
   - **Payload:** Approval decision
   - **Result:** Development approval completed

4. **Dev Tests**
   - **Endpoint:** `POST /api/execution/steps/run-dev-tests/execute`
   - **Payload:** Test results
   - **Result:** Development tests completed

5. **Dev Deployment**
   - **Endpoint:** `POST /api/execution/steps/deploy-to-dev/execute`
   - **Payload:** Deployment details
   - **Result:** Deployed to development environment

### **Phase 3: QA Workflow**
1. **QA Assignment**
   - **Endpoint:** `POST /api/execution/steps/qa-assignment/execute`
   - **Payload:** QA assignment details
   - **Result:** QA testing assigned

2. **Automated QA Tests**
   - **Endpoint:** `POST /api/execution/steps/automated-qa-tests/execute`
   - **Payload:** Automated test results
   - **Result:** Automated tests completed (148/150 passed)

3. **Manual QA Testing**
   - **Endpoint:** `POST /api/execution/steps/manual-qa-testing/execute`
   - **Payload:** Manual test results
   - **Result:** Manual testing completed (23/25 passed)

4. **QA Sign-off**
   - **Endpoint:** `POST /api/execution/steps/qa-sign-off/execute`
   - **Payload:** QA approval decision
   - **Result:** QA team approved for production

### **Phase 4: Product Owner Workflow**
1. **Feature Review**
   - **Endpoint:** `POST /api/execution/steps/feature-review-request/execute`
   - **Payload:** Feature review details
   - **Result:** Feature review initiated

2. **Business Requirements Check**
   - **Endpoint:** `POST /api/execution/steps/business-requirements-check/execute`
   - **Payload:** Business requirements validation
   - **Result:** All business requirements validated

3. **Stakeholder Demo**
   - **Endpoint:** `POST /api/execution/steps/stakeholder-demo/execute`
   - **Payload:** Demo details and feedback
   - **Result:** Demo completed successfully

4. **Go/No-Go Decision**
   - **Endpoint:** `POST /api/execution/steps/go-no-go-decision/execute`
   - **Payload:** Final decision and rationale
   - **Result:** Product Owner approved for production

### **Phase 5: Deployment Workflow**
1. **Pre-deployment Checks**
   - **Endpoint:** `POST /api/execution/steps/pre-deployment-checks/execute`
   - **Payload:** System health checks
   - **Result:** All pre-deployment checks passed

2. **Deployment Approval**
   - **Endpoint:** `POST /api/execution/steps/deployment-approval/execute`
   - **Payload:** DevOps approval
   - **Result:** DevOps approved deployment

3. **Production Deployment**
   - **Endpoint:** `POST /api/execution/steps/production-deployment/execute`
   - **Payload:** Production deployment details
   - **Result:** Deployed to production successfully

4. **Post-deployment Validation**
   - **Endpoint:** `POST /api/execution/steps/post-deployment-validation/execute`
   - **Payload:** Health checks and performance metrics
   - **Result:** Production deployment validated

5. **Deployment Sign-off**
   - **Endpoint:** `POST /api/execution/steps/deployment-sign-off/execute`
   - **Payload:** Final deployment confirmation
   - **Result:** Production deployment completed successfully

### **Phase 6: System Monitoring**
1. **Project Status Check**
   - **Endpoint:** `GET /api/projects/{id}/status`
   - **Result:** Project status retrieved

2. **Monitoring Dashboard**
   - **Endpoint:** `GET /api/monitoring/dashboard`
   - **Result:** System metrics available

3. **Audit Logs**
   - **Endpoint:** `GET /api/logs?action=instance_completed&limit=10`
   - **Result:** Audit trail available

4. **N8N Integration**
   - **Endpoint:** `GET /api/workflow/health`
   - **External API:** N8N workflow engine
   - **Result:** N8N workflow engine healthy

## 🔗 **API Endpoints Used**

### **NestJS API Endpoints (8 endpoints)**
1. `POST /api/projects` - Project creation
2. `GET /api/projects/{id}/workflows` - Workflow listing
3. `POST /api/projects/{id}/workflows/manual` - Manual workflow creation
4. `POST /api/execution/steps/{stepId}/execute` - Step execution (20+ calls)
5. `GET /api/projects/{id}/status` - Project status
6. `GET /api/monitoring/dashboard` - System metrics
7. `GET /api/logs` - Audit logs
8. `GET /api/workflow/health` - N8N health

### **External API Integrations**
1. **Keycloak SSO:** `https://keycloak.getapp.sh`
   - **Purpose:** Authentication and authorization
   - **Used in:** Project Owner authentication

2. **N8N Workflow Engine:** `https://n8n.apps.getapp.sh`
   - **Purpose:** Workflow execution engine
   - **Used in:** All workflow step executions

3. **GetApp API:** `https://api-getapp-dev.apps.getapp.sh`
   - **Purpose:** External project and user management
   - **Used in:** Project creation and team management

## 📊 **Test Data and Metrics**

### **Project Configuration**
```json
{
  "projectId": "ecommerce-web-app-2025",
  "projectName": "E-commerce Web Application",
  "projectType": "web-app",
  "environment": "production",
  "teamMembers": [
    {"role": "dev-lead", "email": "john@company.com", "name": "John Smith"},
    {"role": "qa-lead", "email": "sarah@company.com", "name": "Sarah Johnson"},
    {"role": "product-owner", "email": "mike@company.com", "name": "Mike Wilson"},
    {"role": "deploy-lead", "email": "alex@company.com", "name": "Alex Brown"}
  ]
}
```

### **Test Results**
- **Automated QA Tests:** 148/150 passed (98.7%)
- **Manual QA Tests:** 23/25 passed (92%)
- **Pre-deployment Checks:** 15/15 passed (100%)
- **Production Performance:** 150ms response time, 1000 req/sec throughput, 0.1% error rate

## 🎯 **Expected Outcomes**

### **Success Criteria**
1. ✅ Project created with web-app policy
2. ✅ 4 workflows automatically generated
3. ✅ All workflow steps executed successfully
4. ✅ All approvals and sign-offs completed
5. ✅ Production deployment successful
6. ✅ System monitoring and metrics available
7. ✅ Complete audit trail maintained

### **Integration Points**
1. ✅ **Keycloak SSO:** Authentication flow
2. ✅ **N8N Engine:** Workflow execution
3. ✅ **GetApp API:** Project management
4. ✅ **Database:** All data persisted
5. ✅ **Monitoring:** Real-time metrics
6. ✅ **Audit Logs:** Complete trail

## 🚀 **Running the Test**

```bash
# Make script executable
chmod +x test-real-world-deployment.sh

# Run the complete test
./test-real-world-deployment.sh
```

## 📈 **Test Coverage**

This test covers:
- **20+ API endpoints** across all controllers
- **5 different user roles** with specific permissions
- **4 complete workflows** (dev, qa, product-owner, deploy)
- **20+ workflow steps** with realistic data
- **3 external integrations** (Keycloak, N8N, GetApp)
- **Complete audit trail** for compliance
- **Real-time monitoring** and metrics

## 🔍 **What This Test Validates**

1. **Policy-Driven Automation:** Web-app policy automatically creates 4 workflows
2. **Role-Based Access:** Each role has specific permissions and actions
3. **Workflow Orchestration:** Multi-step workflows with approvals and validations
4. **Integration Capabilities:** External systems (N8N, Keycloak, GetApp)
5. **Monitoring & Observability:** Real-time metrics and audit trails
6. **Enterprise Features:** Compliance, security, and scalability
7. **End-to-End Process:** Complete deployment lifecycle

This test represents a **real-world enterprise scenario** that validates the entire NestJS workflow management system's capabilities for managing complex business processes with full audit trails and compliance features. 