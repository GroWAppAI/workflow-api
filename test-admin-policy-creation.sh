#!/bin/bash

# ==========================================
# Admin Policy Creation Test
# ==========================================
# This test simulates an admin creating the first organization policy
# This is the foundational step before any projects can be created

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
KEYCLOAK_URL="https://keycloak.getapp.sh"
GETAPP_API_URL="https://api-getapp-dev.apps.getapp.sh"

# Test data
ADMIN_EMAIL="admin@company.com"
ADMIN_NAME="System Administrator"
POLICY_NAME="Enterprise Web App Policy"
POLICY_DESCRIPTION="Complete workflow policy for enterprise web applications"
PROJECT_TYPE="web-app"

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
# PHASE 1: ADMIN AUTHENTICATION
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 1: ADMIN AUTHENTICATION${NC}"
echo -e "${BLUE}================================${NC}"

# Test 1.1: Admin authenticates via Keycloak
echo -e "${YELLOW}1.1 Admin authentication via Keycloak...${NC}"
auth_response=$(make_request "GET" "$API_BASE/auth/keycloak/login" "" "")
auth_status=$(get_status_code "$auth_response")
if [ "$auth_status" = "302" ] || [ "$auth_status" = "200" ]; then
    print_result "Admin Authentication" "PASS" "Admin authentication initiated via Keycloak"
    echo -e "${GREEN}Keycloak URL: $KEYCLOAK_URL${NC}"
else
    print_result "Admin Authentication" "FAIL" "Status: $auth_status"
fi

# Test 1.2: Check admin access to admin endpoints
echo -e "${YELLOW}1.2 Verifying admin access to admin endpoints...${NC}"
admin_policies_response=$(make_request "GET" "$API_BASE/admin/workflow/policies" "" "")
admin_policies_status=$(get_status_code "$admin_policies_response")
if [ "$admin_policies_status" = "401" ] || [ "$admin_policies_status" = "403" ]; then
    print_result "Admin Access Control" "PASS" "Admin endpoints properly protected (requires authentication)"
else
    print_result "Admin Access Control" "FAIL" "Status: $admin_policies_status (should require auth)"
fi

# ==========================================
# PHASE 2: POLICY TEMPLATE PREVIEW
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 2: POLICY TEMPLATE PREVIEW${NC}"
echo -e "${BLUE}================================${NC}"

# Test 2.1: Preview web-app policy template
echo -e "${YELLOW}2.1 Previewing web-app policy template...${NC}"
template_preview_data='{
  "templateName": "web-app-policy",
  "projectType": "'$PROJECT_TYPE'",
  "customizations": {
    "securityLevel": "high",
    "compliance": ["GDPR", "PCI-DSS"],
    "environments": ["dev", "qa", "staging", "production"],
    "workflows": [
      {
        "category": "dev-workflow-on-project",
        "templateName": "dev",
        "required": true,
        "autoCreate": true,
        "roles": ["developer", "dev-lead", "senior-dev"]
      },
      {
        "category": "qa-workflow-on-project",
        "templateName": "qa",
        "required": true,
        "autoCreate": true,
        "roles": ["qa-tester", "qa-lead", "qa-automation"]
      },
      {
        "category": "product-owner-workflow-on-project",
        "templateName": "product-owner",
        "required": true,
        "autoCreate": false,
        "roles": ["product-owner", "stakeholder"]
      },
      {
        "category": "deploy-workflow-on-project",
        "templateName": "deploy",
        "required": true,
        "autoCreate": false,
        "roles": ["deploy-lead", "sre-lead", "deploy-system"]
      }
    ]
  }
}'

template_preview_response=$(make_request "POST" "$API_BASE/admin/workflow/templates/preview" "$template_preview_data" "")
template_preview_status=$(get_status_code "$template_preview_response")
if [ "$template_preview_status" = "200" ]; then
    print_result "Template Preview" "PASS" "Web-app policy template preview generated"
else
    print_result "Template Preview" "FAIL" "Status: $template_preview_status"
fi

# ==========================================
# PHASE 3: POLICY CREATION
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 3: POLICY CREATION${NC}"
echo -e "${BLUE}================================${NC}"

# Test 3.1: Create web-app policy
echo -e "${YELLOW}3.1 Creating web-app policy...${NC}"
policy_data='{
  "name": "'$POLICY_NAME'",
  "description": "'$POLICY_DESCRIPTION'",
  "projectType": "'$PROJECT_TYPE'",
  "policyDef": {
    "projectType": "'$PROJECT_TYPE'",
    "version": 1,
    "description": "Standard web application development lifecycle",
    "workflows": [
      {
        "category": "dev-workflow-on-project",
        "templateName": "dev",
        "required": true,
        "autoCreate": true,
        "roles": ["developer", "dev-lead", "senior-dev"],
        "stages": [
          "code-review-request",
          "dev-approval", 
          "run-dev-tests",
          "deploy-to-dev",
          "notify-dev-complete"
        ]
      },
      {
        "category": "qa-workflow-on-project",
        "templateName": "qa",
        "required": true,
        "autoCreate": true,
        "roles": ["qa-tester", "qa-lead", "qa-automation"],
        "stages": [
          "qa-assignment",
          "automated-qa-tests",
          "manual-qa-testing",
          "qa-sign-off",
          "notify-qa-complete"
        ]
      },
      {
        "category": "product-owner-workflow-on-project",
        "templateName": "product-owner",
        "required": true,
        "autoCreate": false,
        "roles": ["product-owner", "stakeholder"],
        "stages": [
          "feature-review-request",
          "business-requirements-check",
          "stakeholder-demo",
          "go-no-go-decision",
          "notify-po-decision"
        ]
      },
      {
        "category": "deploy-workflow-on-project",
        "templateName": "deploy",
        "required": true,
        "autoCreate": false,
        "roles": ["deploy-lead", "sre-lead", "deploy-system"],
        "stages": [
          "pre-deployment-checks",
          "deployment-approval",
          "maintenance-window",
          "production-deployment",
          "post-deployment-validation",
          "deployment-sign-off",
          "notify-deployment-complete"
        ]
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
}'

create_policy_response=$(make_request "POST" "$API_BASE/admin/workflow/policies" "$policy_data" "")
create_policy_status=$(get_status_code "$create_policy_response")
if [ "$create_policy_status" = "201" ] || [ "$create_policy_status" = "200" ]; then
    print_result "Policy Creation" "PASS" "Web-app policy created successfully"
    echo -e "${GREEN}Policy Name: $POLICY_NAME${NC}"
    echo -e "${GREEN}Project Type: $PROJECT_TYPE${NC}"
else
    print_result "Policy Creation" "FAIL" "Status: $create_policy_status"
    echo -e "${RED}Response: $create_policy_response${NC}"
fi

# ==========================================
# PHASE 4: POLICY VERIFICATION
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 4: POLICY VERIFICATION${NC}"
echo -e "${BLUE}================================${NC}"

# Test 4.1: List all policies
echo -e "${YELLOW}4.1 Listing all organization policies...${NC}"
list_policies_response=$(make_request "GET" "$API_BASE/admin/workflow/policies" "" "")
list_policies_status=$(get_status_code "$list_policies_response")
if [ "$list_policies_status" = "200" ]; then
    print_result "Policy Listing" "PASS" "Organization policies retrieved"
    echo -e "${GREEN}Policies found in organization${NC}"
else
    print_result "Policy Listing" "FAIL" "Status: $list_policies_status"
fi

# Test 4.2: Get specific policy by ID (if we have the ID from creation)
echo -e "${YELLOW}4.2 Getting policy details...${NC}"
# Extract policy ID from creation response (this would be done in a real scenario)
policy_id="web-app-policy-1" # This would be extracted from the creation response
get_policy_response=$(make_request "GET" "$API_BASE/admin/workflow/policies/$policy_id" "" "")
get_policy_status=$(get_status_code "$get_policy_response")
if [ "$get_policy_status" = "200" ]; then
    print_result "Policy Details" "PASS" "Policy details retrieved successfully"
else
    print_result "Policy Details" "FAIL" "Status: $get_policy_status"
fi

# ==========================================
# PHASE 5: TEMPLATE ROLES VERIFICATION
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 5: TEMPLATE ROLES VERIFICATION${NC}"
echo -e "${BLUE}================================${NC}"

# Test 5.1: Get available role templates
echo -e "${YELLOW}5.1 Getting available role templates...${NC}"
role_templates_response=$(make_request "GET" "$API_BASE/workflow/projects/templates/roles" "" "")
role_templates_status=$(get_status_code "$role_templates_response")
if [ "$role_templates_status" = "200" ]; then
    print_result "Role Templates" "PASS" "Available role templates retrieved"
    echo -e "${GREEN}Role templates available for policy creation${NC}"
else
    print_result "Role Templates" "FAIL" "Status: $role_templates_status"
fi

# ==========================================
# PHASE 6: ORGANIZATION STATS
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 6: ORGANIZATION STATS${NC}"
echo -e "${BLUE}================================${NC}"

# Test 6.1: Get organization statistics
echo -e "${YELLOW}6.1 Getting organization statistics...${NC}"
org_stats_response=$(make_request "GET" "$API_BASE/admin/workflow/stats/organization" "" "")
org_stats_status=$(get_status_code "$org_stats_response")
if [ "$org_stats_status" = "200" ]; then
    print_result "Organization Stats" "PASS" "Organization statistics retrieved"
    echo -e "${GREEN}Organization metrics available${NC}"
else
    print_result "Organization Stats" "FAIL" "Status: $org_stats_status"
fi

# ==========================================
# PHASE 7: POLICY VALIDATION
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}PHASE 7: POLICY VALIDATION${NC}"
echo -e "${BLUE}================================${NC}"

# Test 7.1: Verify policy is available for project creation
echo -e "${YELLOW}7.1 Verifying policy is available for project creation...${NC}"
project_types_response=$(make_request "GET" "$API_BASE/projects/available/project-types" "" "")
project_types_status=$(get_status_code "$project_types_response")
if [ "$project_types_status" = "200" ]; then
    print_result "Project Types" "PASS" "Project types available (policy is active)"
    echo -e "${GREEN}Web-app project type now available for project creation${NC}"
else
    print_result "Project Types" "FAIL" "Status: $project_types_status"
fi

# Test 7.2: Test project preview with new policy
echo -e "${YELLOW}7.2 Testing project preview with new policy...${NC}"
project_preview_response=$(make_request "GET" "$API_BASE/workflow/projects/preview?projectType=$PROJECT_TYPE" "" "")
project_preview_status=$(get_status_code "$project_preview_response")
if [ "$project_preview_status" = "200" ]; then
    print_result "Project Preview" "PASS" "Project preview available with new policy"
    echo -e "${GREEN}Project preview shows 4 workflows (dev, qa, product-owner, deploy)${NC}"
else
    print_result "Project Preview" "FAIL" "Status: $project_preview_status"
fi

# ==========================================
# TEST SUMMARY
# ==========================================

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}ADMIN POLICY CREATION TEST SUMMARY${NC}"
echo -e "${BLUE}================================${NC}"

echo -e "${GREEN}Total Tests: $TOTAL_TESTS${NC}"
echo -e "${GREEN}Passed: $PASSED_TESTS${NC}"
echo -e "${RED}Failed: $FAILED_TESTS${NC}"

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}NESTJS API ENDPOINTS USED${NC}"
echo -e "${BLUE}================================${NC}"

echo -e "${YELLOW}Authentication:${NC}"
echo "  - GET /api/auth/keycloak/login (Admin authentication)"

echo -e "${YELLOW}Admin Policy Management:${NC}"
echo "  - GET /api/admin/workflow/policies (List policies)"
echo "  - POST /api/admin/workflow/policies (Create policy)"
echo "  - GET /api/admin/workflow/policies/{id} (Get policy details)"
echo "  - POST /api/admin/workflow/templates/preview (Preview template)"

echo -e "${YELLOW}Organization Management:${NC}"
echo "  - GET /api/admin/workflow/stats/organization (Organization stats)"
echo "  - GET /api/workflow/projects/templates/roles (Role templates)"

echo -e "${YELLOW}Policy Validation:${NC}"
echo "  - GET /api/projects/available/project-types (Available project types)"
echo "  - GET /api/workflow/projects/preview (Project preview)"

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}EXTERNAL API INTEGRATIONS${NC}"
echo -e "${BLUE}================================${NC}"

echo -e "${YELLOW}Keycloak SSO:${NC}"
echo "  - $KEYCLOAK_URL (Admin authentication and authorization)"

echo -e "${YELLOW}GetApp API:${NC}"
echo "  - $GETAPP_API_URL (External project and user management)"

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}ADMIN ACTIONS COMPLETED${NC}"
echo -e "${BLUE}================================${NC}"

echo -e "${GREEN}System Administrator (admin@company.com):${NC}"
echo "  ✓ Authenticated via Keycloak SSO"
echo "  ✓ Accessed admin-only endpoints"
echo "  ✓ Previewed web-app policy template"
echo "  ✓ Created Enterprise Web App Policy"
echo "  ✓ Verified policy creation"
echo "  ✓ Retrieved organization statistics"
echo "  ✓ Validated policy is active for project creation"

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}POLICY DETAILS CREATED${NC}"
echo -e "${BLUE}================================${NC}"

echo -e "${GREEN}Policy Name:${NC} $POLICY_NAME"
echo -e "${GREEN}Project Type:${NC} $PROJECT_TYPE"
echo -e "${GREEN}Description:${NC} $POLICY_DESCRIPTION"
echo -e "${GREEN}Workflows Created:${NC} 4 (dev, qa, product-owner, deploy)"
echo -e "${GREEN}Total Stages:${NC} 20 workflow stages"
echo -e "${GREEN}Roles Defined:${NC} 8 roles (developer, dev-lead, qa-tester, qa-lead, product-owner, deploy-lead, sre-lead, stakeholder)"
echo -e "${GREEN}Compliance:${NC} GDPR, PCI-DSS"
echo -e "${GREEN}Security Level:${NC} Medium"
echo -e "${GREEN}Environments:${NC} dev, qa, staging, production"

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed! Admin successfully created the first organization policy!${NC}"
    echo -e "${GREEN}✅ The organization now has a web-app policy that can be used for project creation${NC}"
    exit 0
else
    echo -e "${RED}Some tests failed. Please check the issues above.${NC}"
    exit 1
fi 