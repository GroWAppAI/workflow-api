#!/bin/bash

echo "🔍 UI Test Configuration Diagnostics"
echo "===================================="

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

check_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ PASS${NC}: $2"
    else
        echo -e "${RED}❌ FAIL${NC}: $2"
    fi
}

echo -e "${BLUE}1. Process Check${NC}"
echo "----------------"
running_processes=$(ps aux | grep -E "(node|react|nest)" | grep -v grep | wc -l)
echo "Running Node processes: $running_processes"
if [ $running_processes -gt 4 ]; then
    echo -e "${YELLOW}⚠️  Multiple processes detected - potential conflicts${NC}"
    ps aux | grep -E "(node|react|nest)" | grep -v grep | head -5
fi

echo ""
echo -e "${BLUE}2. Port Check${NC}"
echo "-------------"
port_3000=$(lsof -ti:3000 2>/dev/null | wc -l)
port_3002=$(lsof -ti:3002 2>/dev/null | wc -l)

check_status $((port_3000 == 1)) "Port 3000 has exactly one process"
check_status $((port_3002 == 1)) "Port 3002 has exactly one process"

if [ $port_3000 -gt 1 ] || [ $port_3002 -gt 1 ]; then
    echo -e "${YELLOW}Port details:${NC}"
    lsof -i :3000 -i :3002 2>/dev/null || echo "No processes on target ports"
fi

echo ""
echo -e "${BLUE}3. API Configuration Check${NC}"
echo "---------------------------"

# Check backend API
backend_response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/api/workflow/health 2>/dev/null)
check_status $((backend_response == 200)) "Backend API responding (port 3000)"

# Check frontend
frontend_response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3002 2>/dev/null)
check_status $((frontend_response == 200)) "Frontend responding (port 3002)"

# Check proxy configuration
if [ -f "test-ui/package.json" ]; then
    proxy_config=$(grep -o '"proxy":[^,]*' test-ui/package.json 2>/dev/null)
    if [ -n "$proxy_config" ]; then
        echo -e "${GREEN}✅ PASS${NC}: React proxy configured: $proxy_config"
    else
        echo -e "${RED}❌ FAIL${NC}: React proxy not configured"
    fi
fi

echo ""
echo -e "${BLUE}4. API Client Configuration${NC}"
echo "----------------------------"
if [ -f "test-ui/src/api/client.js" ]; then
    api_config=$(grep -n "API_BASE_URL\|baseURL" test-ui/src/api/client.js)
    echo "API client configuration:"
    echo "$api_config"
fi

echo ""
echo -e "${BLUE}5. CORS Test${NC}"
echo "------------"
cors_test=$(curl -s -H "Origin: http://localhost:3002" http://localhost:3000/api/workflow/health 2>/dev/null)
if [ $? -eq 0 ] && [ -n "$cors_test" ]; then
    check_status 0 "CORS working from frontend to backend"
else
    check_status 1 "CORS test failed"
fi

echo ""
echo -e "${BLUE}6. Environment Variables${NC}"
echo "------------------------"
echo "NODE_ENV: ${NODE_ENV:-'not set'}"
echo "N8N_URL: ${N8N_URL:-'not set'}"
echo "REACT_APP_API_URL: ${REACT_APP_API_URL:-'not set (will use proxy)'}"

echo ""
echo -e "${BLUE}7. File Structure Check${NC}"
echo "-----------------------"
check_status $([[ -f "test-ui/package.json" ]]) "test-ui/package.json exists"
check_status $([[ -f "test-ui/src/api/client.js" ]]) "test-ui/src/api/client.js exists"
check_status $([[ -f "src/main.ts" ]]) "src/main.ts exists"
check_status $([[ -f "package.json" ]]) "package.json exists"

echo ""
echo -e "${BLUE}8. Recommended Actions${NC}"
echo "----------------------"
if [ $backend_response -ne 200 ]; then
    echo -e "${YELLOW}• Start backend: npm run start:dev${NC}"
fi
if [ $frontend_response -ne 200 ]; then
    echo -e "${YELLOW}• Start frontend: cd test-ui && PORT=3002 npm start${NC}"
fi
if [ $running_processes -gt 4 ]; then
    echo -e "${YELLOW}• Clean up processes: pkill -f 'node\|react\|nest'${NC}"
fi
if [ $port_3000 -gt 1 ] || [ $port_3002 -gt 1 ]; then
    echo -e "${YELLOW}• Fix port conflicts: lsof -ti:3000,3002 | xargs kill -9${NC}"
fi

echo ""
echo -e "${GREEN}🎯 Quick Start: ./start-ui-test.sh${NC}" 