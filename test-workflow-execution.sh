#!/bin/bash

echo "🔍 Workflow Execution Diagnostics"
echo "=================================="

BASE_URL="http://localhost:3000/api/workflow"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

test_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ PASS${NC}: $2"
    else
        echo -e "${RED}❌ FAIL${NC}: $2"
    fi
}

echo ""
echo "📡 1. Testing n8n Connectivity & Authentication"
echo "-----------------------------------------------"

# Test health endpoint
echo "Testing health endpoint..."
health_response=$(curl -s -o /tmp/health.json -w "%{http_code}" "$BASE_URL/health")
if [ "$health_response" = "200" ]; then
    test_result 0 "Health endpoint accessible"
    echo "Health response:"
    cat /tmp/health.json | jq .
else
    test_result 1 "Health endpoint failed (HTTP $health_response)"
fi

echo ""
echo "🔑 2. Testing N8N API Key Authentication"
echo "----------------------------------------"

# Test direct n8n API call to verify key
echo "Testing direct n8n API access..."
n8n_response=$(curl -s -o /tmp/n8n.json -w "%{http_code}" \
    -H "X-N8N-API-KEY: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4OGRmMDAzMy05NWE5LTQ4MGMtYjE0NS02MjU0OGExYTg4YjQiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzUzMjU5ODg2LCJleHAiOjE3NTU4MzUyMDB9.K5Smhj6UXeJ07LCBnucqj7mORGKomQHzAiaK2uof5OQ" \
    "https://n8n.apps.getapp.sh/rest/settings")

if [ "$n8n_response" = "200" ]; then
    test_result 0 "Direct n8n API authentication successful"
else
    test_result 1 "Direct n8n API authentication failed (HTTP $n8n_response)"
    echo "Response content:"
    cat /tmp/n8n.json
fi

echo ""
echo "📋 3. Testing Workflow Listing"
echo "------------------------------"

# Test workflow list endpoint
echo "Testing workflow list endpoint..."
list_response=$(curl -s -o /tmp/workflows.json -w "%{http_code}" "$BASE_URL/list")
if [ "$list_response" = "200" ]; then
    test_result 0 "Workflow list endpoint accessible"
    workflow_count=$(cat /tmp/workflows.json | jq length)
    echo "Found $workflow_count workflows"
    
    # Show first few workflows
    echo "Sample workflows:"
    cat /tmp/workflows.json | jq -r '.[0:3][] | "  - ID: \(.id), Name: \(.name), Active: \(.active)"' 2>/dev/null || echo "  No workflows found or parsing error"
else
    test_result 1 "Workflow list failed (HTTP $list_response)"
fi

echo ""
echo "🚀 4. Testing Workflow Execution Data Structures"
echo "------------------------------------------------"

# Get first workflow ID for testing
if [ -f /tmp/workflows.json ]; then
    first_workflow_id=$(cat /tmp/workflows.json | jq -r '.[0].id // empty' 2>/dev/null)
    
    if [ -n "$first_workflow_id" ] && [ "$first_workflow_id" != "null" ]; then
        echo "Testing execution with workflow ID: $first_workflow_id"
        
        # Test 1: Basic execution request
        echo "Test 1: Basic execution structure..."
        exec_response1=$(curl -s -o /tmp/exec1.json -w "%{http_code}" \
            -H "Content-Type: application/json" \
            -d "{
                \"workflowInstanceId\": \"$first_workflow_id\",
                \"inputs\": {
                    \"amount\": 1000,
                    \"currency\": \"USD\",
                    \"description\": \"Test execution\"
                }
            }" \
            "$BASE_URL/run")
        
        test_result $([ "$exec_response1" = "200" ] && echo 0 || echo 1) "Basic execution request (HTTP $exec_response1)"
        if [ "$exec_response1" = "200" ]; then
            echo "Execution response:"
            cat /tmp/exec1.json | jq .
        else
            echo "Error response:"
            cat /tmp/exec1.json
        fi
        
        # Test 2: Execution with minimal data
        echo ""
        echo "Test 2: Minimal execution structure..."
        exec_response2=$(curl -s -o /tmp/exec2.json -w "%{http_code}" \
            -H "Content-Type: application/json" \
            -d "{
                \"workflowInstanceId\": \"$first_workflow_id\"
            }" \
            "$BASE_URL/run")
        
        test_result $([ "$exec_response2" = "200" ] && echo 0 || echo 1) "Minimal execution request (HTTP $exec_response2)"
        
        # Test 3: Execution with UUID (if any mappings exist)
        echo ""
        echo "Test 3: Testing UUID-based execution..."
        echo "This would require existing workflow mappings in the database."
        
    else
        echo "❌ No workflows found for execution testing"
    fi
else
    echo "❌ Cannot test execution - no workflow list available"
fi

echo ""
echo "🔧 5. Testing Workflow Management Operations"
echo "--------------------------------------------"

# Test workflow view
if [ -n "$first_workflow_id" ] && [ "$first_workflow_id" != "null" ]; then
    echo "Testing workflow view..."
    view_response=$(curl -s -o /tmp/view.json -w "%{http_code}" "$BASE_URL/view/$first_workflow_id")
    test_result $([ "$view_response" = "200" ] && echo 0 || echo 1) "Workflow view (HTTP $view_response)"
fi

# Test execution listing (requires a mapping ID)
echo "Testing execution listing..."
echo "This requires a valid mapping UUID from the database."

echo ""
echo "🧪 6. Frontend-Backend Communication Test"
echo "-----------------------------------------"

# Simulate frontend requests
echo "Testing CORS and content-type handling..."
frontend_test=$(curl -s -o /tmp/frontend.json -w "%{http_code}" \
    -H "Content-Type: application/json" \
    -H "Origin: http://localhost:3002" \
    "$BASE_URL/health")

test_result $([ "$frontend_test" = "200" ] && echo 0 || echo 1) "Frontend CORS request (HTTP $frontend_test)"

echo ""
echo "📊 7. Summary & Recommendations"
echo "==============================="

echo ""
echo "🔍 Potential Issues Identified:"

# Check for common issues
if [ ! -f /tmp/health.json ] || ! grep -q "ok" /tmp/health.json; then
    echo -e "${RED}• Backend service is not responding properly${NC}"
fi

if [ "$n8n_response" != "200" ]; then
    echo -e "${RED}• N8N API authentication may be failing${NC}"
    echo -e "${YELLOW}  → Check if JWT token is expired${NC}"
    echo -e "${YELLOW}  → Verify N8N_URL environment variable${NC}"
fi

if [ "$list_response" != "200" ]; then
    echo -e "${RED}• Workflow listing is failing${NC}"
    echo -e "${YELLOW}  → This could indicate n8n connectivity issues${NC}"
fi

if [ -z "$first_workflow_id" ] || [ "$first_workflow_id" = "null" ]; then
    echo -e "${YELLOW}• No workflows found for testing${NC}"
    echo -e "${YELLOW}  → Create test workflows in n8n first${NC}"
fi

echo ""
echo "🛠️  Recommended Fixes:"
echo "1. Verify n8n service is accessible at https://n8n.apps.getapp.sh"
echo "2. Check JWT token expiration and refresh if needed"
echo "3. Ensure proper environment variables are set"
echo "4. Create test workflows in n8n for execution testing"
echo "5. Verify database connectivity for workflow mappings"

echo ""
echo "📋 Test files created in /tmp/:"
ls -la /tmp/*.json 2>/dev/null | grep -E "(health|n8n|workflows|exec|view|frontend)\.json" || echo "No test files found" 