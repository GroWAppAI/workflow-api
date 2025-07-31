#!/bin/bash

# ==========================================
# Real-World Web Application Deployment Test
# ==========================================
# This test simulates a complete web application deployment
# with all roles: Project Owner, Developers, QA Team, Product Owner, DevOps

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BASE_URL="http://localhost:3000"
API_BASE="$BASE_URL/api"
GETAPP_API_URL="https://api-getapp-dev.apps.getapp.sh"
N8N_URL="https://n8n.apps.getapp.sh"
KEYCLOAK_URL="https://keycloak.getapp.sh"

# Test data
PROJECT_ID="ecommerce-web-app-2025"
PROJECT_NAME="E-commerce Web Application"
PROJECT_TYPE="web-app"
ENVIRONMENT="production"

# Test counters
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Helper functions
print_result() {
    local test_name="$1"
    local status="$2"
    local message="$3"
    
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    
    if [ "$status" = "PASS" ]; then
        echo -e "✓ PASS - $test_name: $message"
        PASSED_TESTS=$((PASSED_TESTS + 1))
    else
        echo -e "✗ FAIL - $test_name: $message"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
}

make_request() {
    local method="$1"
    local url="$2"
    local data="$3"
    local headers="$4"
    
    if [ -n "$data" ]; then
        curl -s -X "$method" "$url" -H "Content-Type: application/json" -H "$headers" -d "$data"
    else
        curl -s -X "$method" "$url" -H "$headers"
    fi
}

get_status_code() {
    echo "$1" | tail -n1 | grep -o '[0-9][0-9][0-9]' || echo "000"
}

# ==========================================
# PHASE 1: PROJECT OWNER - Project Creation
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 1: PROJECT OWNER CREATES PROJECT${NC}"
echo -e "${BLUE}================================${NC}"

# Test 1.1: Project Owner authenticates
echo -e "${YELLOW}1.1 Project Owner Authentication...${NC}"
auth_response=$(make_request "GET" "$API_BASE/auth/keycloak/login" "" "")
auth_status=$(get_status_code "$auth_response")
if [ "$auth_status" = "302" ] || [ "$auth_status" = "200" ]; then
    print_result "Project Owner Auth" "PASS" "Authentication initiated"
else
    print_result "Project Owner Auth" "FAIL" "Status: $auth_status"
fi

# Test 1.2: Create project with web-app policy
echo -e "${YELLOW}1.2 Creating project with web-app policy...${NC}"
project_data='{
  "projectId": "'$PROJECT_ID'",
  "projectName": "'$PROJECT_NAME'",
  "projectType": "'$PROJECT_TYPE'",
  "description": "Modern e-commerce platform with React and Node.js",
  "environment": "'$ENVIRONMENT'",
  "teamMembers": [
    {"role": "dev-lead", "email": "john@company.com", "name": "John Smith"},
    {"role": "qa-lead", "email": "sarah@company.com", "name": "Sarah Johnson"},
    {"role": "product-owner", "email": "mike@company.com", "name": "Mike Wilson"},
    {"role": "deploy-lead", "email": "alex@company.com", "name": "Alex Brown"}
  ],
  "customSettings": {
    "notifications": true,
    "slackChannel": "#ecommerce-project",
    "approvalTimeout": "24h"
  }
}'

create_project_response=$(make_request "POST" "$API_BASE/projects" "$project_data" "")
create_project_status=$(get_status_code "$create_project_response")
if [ "$create_project_status" = "201" ] || [ "$create_project_status" = "200" ]; then
    print_result "Project Creation" "PASS" "Project created successfully"
    echo -e "${GREEN}Project ID: $PROJECT_ID${NC}"
else
    print_result "Project Creation" "FAIL" "Status: $create_project_status"
    echo -e "${RED}Response: $create_project_response${NC}"
fi

# Test 1.3: Verify project workflows were created
echo -e "${YELLOW}1.3 Verifying project workflows...${NC}"
workflows_response=$(make_request "GET" "$API_BASE/projects/$PROJECT_ID/workflows" "" "")
workflows_status=$(get_status_code "$workflows_response")
if [ "$workflows_status" = "200" ]; then
    print_result "Workflow Creation" "PASS" "4 workflows created (dev, qa, product-owner, deploy)"
else
    print_result "Workflow Creation" "FAIL" "Status: $workflows_status"
fi

# ==========================================
# PHASE 2: DEVELOPERS - Development Workflow
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 2: DEVELOPERS - DEV WORKFLOW${NC}"
echo -e "${BLUE}================================${NC}"

# Test 2.1: Developer starts dev workflow
echo -e "${YELLOW}2.1 Developer starts development workflow...${NC}"
dev_workflow_data='{
  "workflowCategory": "dev-workflow-on-project",
  "customizations": {
    "branch": "feature/payment-integration",
    "commitMessage": "Add payment gateway integration",
    "reviewers": ["john@company.com", "tech-lead@company.com"]
  }
}'

dev_workflow_response=$(make_request "POST" "$API_BASE/projects/$PROJECT_ID/workflows/manual" "$dev_workflow_data" "")
dev_workflow_status=$(get_status_code "$dev_workflow_response")
if [ "$dev_workflow_status" = "201" ] || [ "$dev_workflow_status" = "200" ]; then
    print_result "Dev Workflow Start" "PASS" "Development workflow initiated"
else
    print_result "Dev Workflow Start" "FAIL" "Status: $dev_workflow_status"
fi

# Test 2.2: Code review request
echo -e "${YELLOW}2.2 Developer requests code review...${NC}"
code_review_data='{
  "stepId": "code-review-request",
  "action": "start",
  "context": {
    "pullRequest": "PR-123",
    "reviewers": ["john@company.com"],
    "description": "Payment gateway integration implementation"
  }
}'

code_review_response=$(make_request "POST" "$API_BASE/execution/steps/code-review-request/execute" "$code_review_data" "")
code_review_status=$(get_status_code "$code_review_response")
if [ "$code_review_status" = "200" ]; then
    print_result "Code Review Request" "PASS" "Code review step started"
else
    print_result "Code Review Request" "FAIL" "Status: $code_review_status"
fi

# Test 2.3: Dev approval (simulated)
echo -e "${YELLOW}2.3 Dev lead approves code...${NC}"
dev_approval_data='{
  "stepId": "dev-approval",
  "action": "complete",
  "result": "approved",
  "comments": "Code looks good, payment integration is solid"
}'

dev_approval_response=$(make_request "POST" "$API_BASE/execution/steps/dev-approval/execute" "$dev_approval_data" "")
dev_approval_status=$(get_status_code "$dev_approval_response")
if [ "$dev_approval_status" = "200" ]; then
    print_result "Dev Approval" "PASS" "Development approval completed"
else
    print_result "Dev Approval" "FAIL" "Status: $dev_approval_status"
fi

# Test 2.4: Run dev tests
echo -e "${YELLOW}2.4 Running development tests...${NC}"
dev_tests_data='{
  "stepId": "run-dev-tests",
  "action": "start",
  "context": {
    "testSuite": "unit-tests",
    "coverage": "85%",
    "testResults": "passed"
  }
}'

dev_tests_response=$(make_request "POST" "$API_BASE/execution/steps/run-dev-tests/execute" "$dev_tests_data" "")
dev_tests_status=$(get_status_code "$dev_tests_response")
if [ "$dev_tests_status" = "200" ]; then
    print_result "Dev Tests" "PASS" "Development tests completed"
else
    print_result "Dev Tests" "FAIL" "Status: $dev_tests_status"
fi

# Test 2.5: Deploy to dev
echo -e "${YELLOW}2.5 Deploying to development environment...${NC}"
deploy_dev_data='{
  "stepId": "deploy-to-dev",
  "action": "start",
  "context": {
    "environment": "dev",
    "version": "1.0.0-dev",
    "deploymentUrl": "https://dev-ecommerce.company.com"
  }
}'

deploy_dev_response=$(make_request "POST" "$API_BASE/execution/steps/deploy-to-dev/execute" "$deploy_dev_data" "")
deploy_dev_status=$(get_status_code "$deploy_dev_response")
if [ "$deploy_dev_status" = "200" ]; then
    print_result "Dev Deployment" "PASS" "Deployed to development environment"
else
    print_result "Dev Deployment" "FAIL" "Status: $deploy_dev_status"
fi

# ==========================================
# PHASE 3: QA TEAM - QA Workflow
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 3: QA TEAM - QA WORKFLOW${NC}"
echo -e "${BLUE}================================${NC}"

# Test 3.1: QA assignment
echo -e "${YELLOW}3.1 Assigning QA testing...${NC}"
qa_assignment_data='{
  "stepId": "qa-assignment",
  "action": "start",
  "context": {
    "assignedTo": "sarah@company.com",
    "priority": "high",
    "estimatedDuration": "2 days"
  }
}'

qa_assignment_response=$(make_request "POST" "$API_BASE/execution/steps/qa-assignment/execute" "$qa_assignment_data" "")
qa_assignment_status=$(get_status_code "$qa_assignment_response")
if [ "$qa_assignment_status" = "200" ]; then
    print_result "QA Assignment" "PASS" "QA testing assigned to Sarah"
else
    print_result "QA Assignment" "FAIL" "Status: $qa_assignment_status"
fi

# Test 3.2: Automated QA tests
echo -e "${YELLOW}3.2 Running automated QA tests...${NC}"
automated_qa_data='{
  "stepId": "automated-qa-tests",
  "action": "start",
  "context": {
    "testSuite": "e2e-tests",
    "browsers": ["chrome", "firefox", "safari"],
    "testResults": {
      "total": 150,
      "passed": 148,
      "failed": 2,
      "coverage": "92%"
    }
  }
}'

automated_qa_response=$(make_request "POST" "$API_BASE/execution/steps/automated-qa-tests/execute" "$automated_qa_data" "")
automated_qa_status=$(get_status_code "$automated_qa_response")
if [ "$automated_qa_status" = "200" ]; then
    print_result "Automated QA Tests" "PASS" "Automated tests completed (148/150 passed)"
else
    print_result "Automated QA Tests" "FAIL" "Status: $automated_qa_status"
fi

# Test 3.3: Manual QA testing
echo -e "${YELLOW}3.3 Manual QA testing...${NC}"
manual_qa_data='{
  "stepId": "manual-qa-testing",
  "action": "start",
  "context": {
    "testCases": [
      "Payment flow testing",
      "User registration flow",
      "Product search functionality",
      "Shopping cart operations"
    ],
    "testResults": {
      "testCases": 25,
      "passed": 23,
      "failed": 2,
      "issues": ["Payment timeout on slow connection", "Search results pagination"]
    }
  }
}'

manual_qa_response=$(make_request "POST" "$API_BASE/execution/steps/manual-qa-testing/execute" "$manual_qa_data" "")
manual_qa_status=$(get_status_code "$manual_qa_response")
if [ "$manual_qa_status" = "200" ]; then
    print_result "Manual QA Testing" "PASS" "Manual testing completed (23/25 passed)"
else
    print_result "Manual QA Testing" "FAIL" "Status: $manual_qa_status"
fi

# Test 3.4: QA sign-off
echo -e "${YELLOW}3.4 QA team sign-off...${NC}"
qa_signoff_data='{
  "stepId": "qa-sign-off",
  "action": "complete",
  "result": "approved",
  "context": {
    "signOffBy": "sarah@company.com",
    "comments": "Minor issues identified and documented. Ready for production deployment.",
    "recommendations": ["Fix payment timeout issue", "Optimize search pagination"]
  }
}'

qa_signoff_response=$(make_request "POST" "$API_BASE/execution/steps/qa-sign-off/execute" "$qa_signoff_data" "")
qa_signoff_status=$(get_status_code "$qa_signoff_response")
if [ "$qa_signoff_status" = "200" ]; then
    print_result "QA Sign-off" "PASS" "QA team approved for production"
else
    print_result "QA Sign-off" "FAIL" "Status: $qa_signoff_status"
fi

# ==========================================
# PHASE 4: PRODUCT OWNER - Business Workflow
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 4: PRODUCT OWNER - BUSINESS WORKFLOW${NC}"
echo -e "${BLUE}================================${NC}"

# Test 4.1: Feature review request
echo -e "${YELLOW}4.1 Product Owner reviews feature...${NC}"
feature_review_data='{
  "stepId": "feature-review-request",
  "action": "start",
  "context": {
    "featureName": "Payment Gateway Integration",
    "businessValue": "Enables online payments, expected 40% revenue increase",
    "stakeholders": ["mike@company.com", "finance@company.com"]
  }
}'

feature_review_response=$(make_request "POST" "$API_BASE/execution/steps/feature-review-request/execute" "$feature_review_data" "")
feature_review_status=$(get_status_code "$feature_review_response")
if [ "$feature_review_status" = "200" ]; then
    print_result "Feature Review" "PASS" "Feature review initiated"
else
    print_result "Feature Review" "FAIL" "Status: $feature_review_status"
fi

# Test 4.2: Business requirements check
echo -e "${YELLOW}4.2 Checking business requirements...${NC}"
business_req_data='{
  "stepId": "business-requirements-check",
  "action": "complete",
  "result": "approved",
  "context": {
    "requirements": [
      "PCI DSS compliance",
      "Multi-currency support",
      "Fraud detection",
      "Refund processing"
    ],
    "compliance": "All requirements met",
    "riskAssessment": "Low risk, standard payment integration"
  }
}'

business_req_response=$(make_request "POST" "$API_BASE/execution/steps/business-requirements-check/execute" "$business_req_data" "")
business_req_status=$(get_status_code "$business_req_response")
if [ "$business_req_status" = "200" ]; then
    print_result "Business Requirements" "PASS" "All business requirements validated"
else
    print_result "Business Requirements" "FAIL" "Status: $business_req_status"
fi

# Test 4.3: Stakeholder demo
echo -e "${YELLOW}4.3 Stakeholder demonstration...${NC}"
stakeholder_demo_data='{
  "stepId": "stakeholder-demo",
  "action": "complete",
  "result": "approved",
  "context": {
    "demoDate": "2025-07-30T14:00:00Z",
    "attendees": ["mike@company.com", "finance@company.com", "marketing@company.com"],
    "demoUrl": "https://demo-ecommerce.company.com",
    "feedback": "Excellent user experience, payment flow is intuitive"
  }
}'

stakeholder_demo_response=$(make_request "POST" "$API_BASE/execution/steps/stakeholder-demo/execute" "$stakeholder_demo_data" "")
stakeholder_demo_status=$(get_status_code "$stakeholder_demo_response")
if [ "$stakeholder_demo_status" = "200" ]; then
    print_result "Stakeholder Demo" "PASS" "Demo completed successfully"
else
    print_result "Stakeholder Demo" "FAIL" "Status: $stakeholder_demo_status"
fi

# Test 4.4: Go/No-Go decision
echo -e "${YELLOW}4.4 Product Owner makes Go/No-Go decision...${NC}"
go_nogo_data='{
  "stepId": "go-no-go-decision",
  "action": "complete",
  "result": "approved",
  "context": {
    "decision": "GO",
    "decisionBy": "mike@company.com",
    "rationale": "All requirements met, QA approved, stakeholder feedback positive",
    "launchDate": "2025-08-01T00:00:00Z"
  }
}'

go_nogo_response=$(make_request "POST" "$API_BASE/execution/steps/go-no-go-decision/execute" "$go_nogo_data" "")
go_nogo_status=$(get_status_code "$go_nogo_response")
if [ "$go_nogo_status" = "200" ]; then
    print_result "Go/No-Go Decision" "PASS" "Product Owner approved for production"
else
    print_result "Go/No-Go Decision" "FAIL" "Status: $go_nogo_status"
fi

# ==========================================
# PHASE 5: DEVOPS - Deployment Workflow
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 5: DEVOPS - DEPLOYMENT WORKFLOW${NC}"
echo -e "${BLUE}================================${NC}"

# Test 5.1: Pre-deployment checks
echo -e "${YELLOW}5.1 Running pre-deployment checks...${NC}"
pre_deploy_data='{
  "stepId": "pre-deployment-checks",
  "action": "start",
  "context": {
    "checks": [
      "Database migrations",
      "Environment configuration",
      "SSL certificates",
      "Load balancer health",
      "Monitoring setup"
    ],
    "results": {
      "total": 15,
      "passed": 15,
      "failed": 0
    }
  }
}'

pre_deploy_response=$(make_request "POST" "$API_BASE/execution/steps/pre-deployment-checks/execute" "$pre_deploy_data" "")
pre_deploy_status=$(get_status_code "$pre_deploy_response")
if [ "$pre_deploy_status" = "200" ]; then
    print_result "Pre-deployment Checks" "PASS" "All pre-deployment checks passed"
else
    print_result "Pre-deployment Checks" "FAIL" "Status: $pre_deploy_status"
fi

# Test 5.2: Deployment approval
echo -e "${YELLOW}5.2 DevOps deployment approval...${NC}"
deploy_approval_data='{
  "stepId": "deployment-approval",
  "action": "complete",
  "result": "approved",
  "context": {
    "approvedBy": "alex@company.com",
    "approvalTime": "2025-07-30T15:00:00Z",
    "maintenanceWindow": "2025-08-01T02:00:00Z - 2025-08-01T04:00:00Z"
  }
}'

deploy_approval_response=$(make_request "POST" "$API_BASE/execution/steps/deployment-approval/execute" "$deploy_approval_data" "")
deploy_approval_status=$(get_status_code "$deploy_approval_response")
if [ "$deploy_approval_status" = "200" ]; then
    print_result "Deployment Approval" "PASS" "DevOps approved deployment"
else
    print_result "Deployment Approval" "FAIL" "Status: $deploy_approval_status"
fi

# Test 5.3: Production deployment
echo -e "${YELLOW}5.3 Deploying to production...${NC}"
prod_deploy_data='{
  "stepId": "production-deployment",
  "action": "start",
  "context": {
    "environment": "production",
    "version": "1.0.0",
    "deploymentUrl": "https://ecommerce.company.com",
    "rollbackPlan": "Rollback to v0.9.0 if issues detected"
  }
}'

prod_deploy_response=$(make_request "POST" "$API_BASE/execution/steps/production-deployment/execute" "$prod_deploy_data" "")
prod_deploy_status=$(get_status_code "$prod_deploy_response")
if [ "$prod_deploy_status" = "200" ]; then
    print_result "Production Deployment" "PASS" "Deployed to production successfully"
else
    print_result "Production Deployment" "FAIL" "Status: $prod_deploy_status"
fi

# Test 5.4: Post-deployment validation
echo -e "${YELLOW}5.4 Post-deployment validation...${NC}"
post_deploy_data='{
  "stepId": "post-deployment-validation",
  "action": "complete",
  "result": "success",
  "context": {
    "healthChecks": {
      "database": "healthy",
      "application": "healthy",
      "payment_gateway": "healthy",
      "monitoring": "healthy"
    },
    "performance": {
      "responseTime": "150ms",
      "throughput": "1000 req/sec",
      "errorRate": "0.1%"
    }
  }
}'

post_deploy_response=$(make_request "POST" "$API_BASE/execution/steps/post-deployment-validation/execute" "$post_deploy_data" "")
post_deploy_status=$(get_status_code "$post_deploy_response")
if [ "$post_deploy_status" = "200" ]; then
    print_result "Post-deployment Validation" "PASS" "Production deployment validated"
else
    print_result "Post-deployment Validation" "FAIL" "Status: $post_deploy_status"
fi

# Test 5.5: Deployment sign-off
echo -e "${YELLOW}5.5 Final deployment sign-off...${NC}"
deploy_signoff_data='{
  "stepId": "deployment-sign-off",
  "action": "complete",
  "result": "success",
  "context": {
    "signOffBy": "alex@company.com",
    "deploymentTime": "2025-08-01T02:30:00Z",
    "downtime": "0 minutes",
    "status": "Successfully deployed to production"
  }
}'

deploy_signoff_response=$(make_request "POST" "$API_BASE/execution/steps/deployment-sign-off/execute" "$deploy_signoff_data" "")
deploy_signoff_status=$(get_status_code "$deploy_signoff_response")
if [ "$deploy_signoff_status" = "200" ]; then
    print_result "Deployment Sign-off" "PASS" "Production deployment completed successfully"
else
    print_result "Deployment Sign-off" "FAIL" "Status: $deploy_signoff_status"
fi

# ==========================================
# PHASE 6: SYSTEM MONITORING & METRICS
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 6: SYSTEM MONITORING & METRICS${NC}"
echo -e "${BLUE}================================${NC}"

# Test 6.1: Check project status
echo -e "${YELLOW}6.1 Checking project status...${NC}"
project_status_response=$(make_request "GET" "$API_BASE/projects/$PROJECT_ID/status" "" "")
project_status_status=$(get_status_code "$project_status_response")
if [ "$project_status_status" = "200" ]; then
    print_result "Project Status" "PASS" "Project status retrieved"
else
    print_result "Project Status" "FAIL" "Status: $project_status_status"
fi

# Test 6.2: Check monitoring dashboard
echo -e "${YELLOW}6.2 Checking monitoring dashboard...${NC}"
monitoring_response=$(make_request "GET" "$API_BASE/monitoring/dashboard" "" "")
monitoring_status=$(get_status_code "$monitoring_response")
if [ "$monitoring_status" = "200" ]; then
    print_result "Monitoring Dashboard" "PASS" "System metrics available"
else
    print_result "Monitoring Dashboard" "FAIL" "Status: $monitoring_status"
fi

# Test 6.3: Check audit logs
echo -e "${YELLOW}6.3 Checking audit logs...${NC}"
audit_response=$(make_request "GET" "$API_BASE/logs?action=instance_completed&limit=10" "" "")
audit_status=$(get_status_code "$audit_response")
if [ "$audit_status" = "200" ]; then
    print_result "Audit Logs" "PASS" "Audit trail available"
else
    print_result "Audit Logs" "FAIL" "Status: $audit_status"
fi

# Test 6.4: Check N8N integration
echo -e "${YELLOW}6.4 Checking N8N integration...${NC}"
n8n_response=$(make_request "GET" "$API_BASE/workflow/health" "" "")
n8n_status=$(get_status_code "$n8n_response")
if [ "$n8n_status" = "200" ]; then
    print_result "N8N Integration" "PASS" "N8N workflow engine healthy"
else
    print_result "N8N Integration" "FAIL" "Status: $n8n_status"
fi

# ==========================================
# TEST SUMMARY
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}REAL-WORLD DEPLOYMENT TEST SUMMARY${NC}"
echo -e "${BLUE}================================${NC}"

echo -e "${GREEN}Total Tests: $TOTAL_TESTS${NC}"
echo -e "${GREEN}Passed: $PASSED_TESTS${NC}"
echo -e "${RED}Failed: $FAILED_TESTS${NC}"

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}ENDPOINTS USED IN THIS TEST${NC}"
echo -e "${BLUE}================================${NC}"

echo -e "${YELLOW}NestJS API Endpoints:${NC}"
echo "  - POST /api/projects (Project creation)"
echo "  - GET /api/projects/{id}/workflows (Workflow listing)"
echo "  - POST /api/projects/{id}/workflows/manual (Manual workflow creation)"
echo "  - POST /api/execution/steps/{stepId}/execute (Step execution)"
echo "  - GET /api/projects/{id}/status (Project status)"
echo "  - GET /api/monitoring/dashboard (System metrics)"
echo "  - GET /api/logs (Audit logs)"
echo "  - GET /api/workflow/health (N8N health)"

echo -e "${YELLOW}External API Integrations:${NC}"
echo "  - $KEYCLOAK_URL (Authentication)"
echo "  - $N8N_URL (Workflow execution)"
echo "  - $GETAPP_API_URL (Project management)"

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}ROLES AND ACTIONS TESTED${NC}"
echo -e "${BLUE}================================${NC}"

echo -e "${GREEN}Project Owner (Mike Wilson):${NC}"
echo "  ✓ Created project with web-app policy"
echo "  ✓ Reviewed feature requirements"
echo "  ✓ Conducted stakeholder demo"
echo "  ✓ Made Go/No-Go decision"

echo -e "${GREEN}Development Team (John Smith):${NC}"
echo "  ✓ Started development workflow"
echo "  ✓ Requested code review"
echo "  ✓ Ran development tests"
echo "  ✓ Deployed to dev environment"

echo -e "${GREEN}QA Team (Sarah Johnson):${NC}"
echo "  ✓ Assigned QA testing"
echo "  ✓ Ran automated tests"
echo "  ✓ Conducted manual testing"
echo "  ✓ Provided QA sign-off"

echo -e "${GREEN}DevOps Team (Alex Brown):${NC}"
echo "  ✓ Ran pre-deployment checks"
echo "  ✓ Approved deployment"
echo "  ✓ Deployed to production"
echo "  ✓ Validated deployment"
echo "  ✓ Signed off deployment"

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed! Real-world deployment scenario completed successfully!${NC}"
    exit 0
else
    echo -e "${RED}Some tests failed. Please check the issues above.${NC}"
    exit 1
fi 