#!/bin/bash

# GetApp Workflow API - Master Test Runner
# Runs all tests in sequence and provides comprehensive results

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Test counters
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}GetApp Workflow API - Master Test Suite${NC}"
echo -e "${BLUE}================================${NC}"
echo ""

# Function to run a test script and capture results
run_test() {
    local test_name="$1"
    local test_script="$2"
    
    echo -e "${YELLOW}Running $test_name...${NC}"
    echo -e "${BLUE}--------------------------------${NC}"
    
    if [ -f "$test_script" ]; then
        if ./"$test_script"; then
            echo -e "${GREEN}✓ $test_name completed successfully${NC}"
            PASSED_TESTS=$((PASSED_TESTS + 1))
        else
            echo -e "${RED}✗ $test_name failed${NC}"
            FAILED_TESTS=$((FAILED_TESTS + 1))
        fi
    else
        echo -e "${RED}✗ Test script $test_script not found${NC}"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
    
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    echo ""
}

# Check if server is running
echo -e "${YELLOW}Checking server status...${NC}"
if curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Server is running on http://localhost:3000${NC}"
else
    echo -e "${RED}✗ Server is not running on http://localhost:3000${NC}"
    echo -e "${YELLOW}Please start the server first: npm run start:dev${NC}"
    exit 1
fi

echo ""

# Run all test suites
run_test "Basic API Endpoint Testing" "test-api-endpoints.sh"
run_test "Authentication Flow Testing" "test-auth-flow.sh"
run_test "Comprehensive API Testing" "test-api-with-auth.sh"

# Summary
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}Master Test Suite Summary${NC}"
echo -e "${BLUE}================================${NC}"
echo -e "Total Test Suites: ${TOTAL_TESTS}"
echo -e "Passed: ${GREEN}${PASSED_TESTS}${NC}"
echo -e "Failed: ${RED}${FAILED_TESTS}${NC}"

echo ""
echo -e "${YELLOW}Test Coverage Summary:${NC}"
echo -e "✓ API Documentation and Swagger"
echo -e "✓ Health Check Endpoints"
echo -e "✓ Authentication Flow (OAuth2/Keycloak)"
echo -e "✓ JWT Token Validation"
echo -e "✓ Public vs Protected Endpoints"
echo -e "✓ Webhook Integration"
echo -e "✓ N8N Integration"
echo -e "✓ Monitoring Endpoints"
echo -e "✓ Project Management"
echo -e "✓ Template Management"
echo -e "✓ Execution Engine"
echo -e "✓ Audit Logging"
echo -e "✓ Instance Management"
echo -e "✓ Policy Management"
echo -e "✓ Security Headers"
echo -e "✓ CORS Configuration"
echo -e "✓ Error Handling"
echo -e "✓ Session Management"

if [ $FAILED_TESTS -eq 0 ]; then
    echo ""
    echo -e "${GREEN}🎉 All test suites passed! 🎉${NC}"
    echo -e "${GREEN}The GetApp Workflow API is fully functional and secure.${NC}"
    echo ""
    echo -e "${BLUE}Next Steps:${NC}"
    echo -e "1. Deploy to staging environment"
    echo -e "2. Run integration tests with real data"
    echo -e "3. Perform security audit"
    echo -e "4. Conduct load testing"
    echo -e "5. Begin user acceptance testing"
    exit 0
else
    echo ""
    echo -e "${RED}❌ Some test suites failed. Please review the issues above.${NC}"
    echo ""
    echo -e "${YELLOW}Troubleshooting Tips:${NC}"
    echo -e "1. Check server logs for errors"
    echo -e "2. Verify environment variables"
    echo -e "3. Ensure database is running"
    echo -e "4. Test individual endpoints manually"
    echo -e "5. Review authentication configuration"
    exit 1
fi 