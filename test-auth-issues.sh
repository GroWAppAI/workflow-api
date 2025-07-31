#!/bin/bash

# 🔧 CRITICAL ISSUES TEST SCRIPT
# Testing Authentication Token Issues and API Validation Problems

echo "🔧 TESTING CRITICAL ISSUES - PHASE 1"
echo "====================================="

BASE_URL="http://localhost:3000"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Generate a test JWT token (for testing purposes only)
generate_test_token() {
    # This is a test token - in production, this would come from Keycloak
    echo "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0ZXN0LXVzZXIiLCJ1c2VybmFtZSI6InRlc3QiLCJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20iLCJyb2xlcyI6WyJ1c2VyIl0sImlhdCI6MTUxNjIzOTAyMiwiZXhwIjoxNzU1ODM1MjAwfQ.test-signature"
}

TEST_TOKEN=$(generate_test_token)

# Function to test endpoint
test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local expected_status=$4
    local test_name=$5
    local auth_header=$6
    
    echo -e "\n${BLUE}Testing: ${test_name}${NC}"
    echo "Endpoint: ${method} ${endpoint}"
    
    if [ -n "$data" ]; then
        if [ -n "$auth_header" ]; then
            response=$(curl -s -w "\nHTTP_STATUS:%{http_code}" -X ${method} "${BASE_URL}${endpoint}" \
                -H "Content-Type: application/json" \
                -H "Authorization: Bearer ${auth_header}" \
                -d "$data")
        else
            response=$(curl -s -w "\nHTTP_STATUS:%{http_code}" -X ${method} "${BASE_URL}${endpoint}" \
                -H "Content-Type: application/json" \
                -d "$data")
        fi
    else
        if [ -n "$auth_header" ]; then
            response=$(curl -s -w "\nHTTP_STATUS:%{http_code}" -X ${method} "${BASE_URL}${endpoint}" \
                -H "Authorization: Bearer ${auth_header}")
        else
            response=$(curl -s -w "\nHTTP_STATUS:%{http_code}" -X ${method} "${BASE_URL}${endpoint}")
        fi
    fi
    
    http_status=$(echo "$response" | grep "HTTP_STATUS:" | cut -d: -f2)
    response_body=$(echo "$response" | sed '/HTTP_STATUS:/d')
    
    if [ "$http_status" = "$expected_status" ]; then
        echo -e "${GREEN}✅ PASSED: Expected ${expected_status}, got ${http_status}${NC}"
        ((TESTS_PASSED++))
    else
        echo -e "${RED}❌ FAILED: Expected ${expected_status}, got ${http_status}${NC}"
        echo "Response: $response_body"
        ((TESTS_FAILED++))
    fi
}

echo -e "\n${YELLOW}🔐 TESTING AUTHENTICATION ISSUES${NC}"
echo "=========================================="

# Test 1: Public endpoints (should work without auth)
test_endpoint "GET" "/api/workflow/health" "" "200" "Health Check (Public)"

# Test 2: Protected endpoints (should return 401 without token)
test_endpoint "GET" "/api/api/templates" "" "401" "Templates List (Protected - No Token)"

# Test 3: Test with invalid token
test_endpoint "GET" "/api/api/templates" "" "401" "Templates List (Protected - Invalid Token)" "invalid-token"

# Test 4: Test with dummy token (should fail validation)
test_endpoint "GET" "/api/api/templates" "" "401" "Templates List (Protected - Dummy Token)" "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ0ZXN0IiwibmFtZSI6InRlc3QiLCJpYXQiOjE1MTYyMzkwMjJ9.invalid"

echo -e "\n${YELLOW}🔍 TESTING API VALIDATION ISSUES${NC}"
echo "=========================================="

# Test 5: Template validation with missing required fields (should return 201 with validation errors)
test_endpoint "POST" "/api/api/templates/validate" '{
    "steps": []
}' "201" "Template Validation (Missing Required Fields)"

# Test 6: Template validation with complete data (should return 201 with success)
test_endpoint "POST" "/api/api/templates/validate" '{
    "steps": [
        {
            "name": "Step 1",
            "description": "First step",
            "order": 1,
            "role": "user",
            "triggerUrl": "https://httpbin.org/post"
        }
    ]
}' "201" "Template Validation (Complete Data)"

echo -e "\n${YELLOW}🏗️ TESTING PROJECT TYPE CONFIGURATION${NC}"
echo "============================================="

# Test 7: Get available project types
test_endpoint "GET" "/api/projects/available/project-types" "" "200" "Available Project Types"

# Test 8: Test project creation with software-development type (should work with valid token)
test_endpoint "POST" "/api/projects" '{
    "name": "Test Software Project",
    "description": "Test software development project",
    "projectType": "software-development",
    "metadata": {
        "team": "development",
        "priority": "high"
    }
}' "201" "Project Creation (Software Development)" "$TEST_TOKEN"

echo -e "\n${YELLOW}📊 TESTING AUDIT ENDPOINTS${NC}"
echo "====================================="

# Test 9: Security events (should be public for testing)
test_endpoint "GET" "/api/api/logs/security/events" "" "200" "Security Events (Public)"

# Test 10: Failed security attempts (should be public for testing)
test_endpoint "GET" "/api/api/logs/security/failed-attempts" "" "200" "Failed Security Attempts (Public)"

echo -e "\n${YELLOW}🔗 TESTING WEBHOOK ENDPOINTS${NC}"
echo "====================================="

# Test 11: Webhook validation (should be public for testing)
test_endpoint "POST" "/api/api/webhooks/validate" '{
    "url": "https://httpbin.org/post",
    "method": "POST"
}' "201" "Webhook Validation (Public)"

# Test 12: Webhook health check (should be public for testing)
test_endpoint "POST" "/api/api/webhooks/health-check" '{
    "url": "https://httpbin.org/post"
}' "201" "Webhook Health Check (Public)"

echo -e "\n${YELLOW}⚡ TESTING EXECUTION ENDPOINTS${NC}"
echo "====================================="

# Test 13: Bulk start instances (should be public for testing)
test_endpoint "POST" "/api/api/instances/bulk/start" '{
    "instanceIds": ["test-instance-1", "test-instance-2"]
}' "201" "Bulk Start Instances (Public)"

# Test 14: Bulk cancel instances (should be public for testing)
test_endpoint "POST" "/api/api/instances/bulk/cancel" '{
    "instanceIds": ["test-instance-1", "test-instance-2"]
}' "201" "Bulk Cancel Instances (Public)"

echo -e "\n${YELLOW}📋 SUMMARY${NC}"
echo "=========="
echo -e "${GREEN}✅ Tests Passed: ${TESTS_PASSED}${NC}"
echo -e "${RED}❌ Tests Failed: ${TESTS_FAILED}${NC}"
echo -e "${BLUE}📊 Total Tests: $((TESTS_PASSED + TESTS_FAILED))${NC}"

if [ $TESTS_FAILED -gt 0 ]; then
    echo -e "\n${YELLOW}🔧 IDENTIFIED ISSUES:${NC}"
    echo "1. Authentication token validation problems"
    echo "2. API validation issues with template creation"
    echo "3. Missing project type configurations"
    echo "4. Some endpoints returning unexpected status codes"
else
    echo -e "\n${GREEN}🎉 All tests passed! No critical issues found.${NC}"
fi

echo -e "\n${BLUE}📝 NEXT STEPS:${NC}"
echo "1. Fix authentication token validation"
echo "2. Update API validation rules"
echo "3. Add missing project types"
echo "4. Implement comprehensive testing"
echo "5. Complete documentation" 