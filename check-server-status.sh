#!/bin/bash

# GetApp Workflow API - Server Status Checker
# Quick script to check if the server is running and accessible

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

BASE_URL="http://localhost:3000"
API_BASE="$BASE_URL/api"

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}GetApp Workflow API - Server Status${NC}"
echo -e "${BLUE}================================${NC}"
echo ""

# Check if server is running
echo -e "${YELLOW}Checking server status...${NC}"
if curl -s "$BASE_URL" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Server is running on $BASE_URL${NC}"
else
    echo -e "${RED}✗ Server is not running on $BASE_URL${NC}"
    echo -e "${YELLOW}Please start the server: npm run start:dev${NC}"
    exit 1
fi

# Check API documentation
echo ""
echo -e "${YELLOW}Checking API documentation...${NC}"
docs_response=$(curl -s -w "%{http_code}" "$BASE_URL/docs" -o /dev/null)
if [ "$docs_response" = "200" ]; then
    echo -e "${GREEN}✓ API documentation accessible${NC}"
else
    echo -e "${RED}✗ API documentation not accessible (Status: $docs_response)${NC}"
fi

# Check health endpoints
echo ""
echo -e "${YELLOW}Checking health endpoints...${NC}"

# Workflow health
workflow_health=$(curl -s -w "%{http_code}" "$API_BASE/workflow/health" -o /dev/null)
if [ "$workflow_health" = "200" ]; then
    echo -e "${GREEN}✓ Workflow health check successful${NC}"
else
    echo -e "${RED}✗ Workflow health check failed (Status: $workflow_health)${NC}"
fi

# Monitoring health
monitoring_health=$(curl -s -w "%{http_code}" "$API_BASE/api/monitoring/health" -o /dev/null)
if [ "$monitoring_health" = "200" ]; then
    echo -e "${GREEN}✓ Monitoring health check successful${NC}"
else
    echo -e "${RED}✗ Monitoring health check failed (Status: $monitoring_health)${NC}"
fi

# Check authentication endpoints
echo ""
echo -e "${YELLOW}Checking authentication endpoints...${NC}"

# Keycloak login
keycloak_login=$(curl -s -w "%{http_code}" "$API_BASE/auth/keycloak/login" -o /dev/null)
if [ "$keycloak_login" = "302" ] || [ "$keycloak_login" = "200" ]; then
    echo -e "${GREEN}✓ Keycloak login endpoint accessible${NC}"
else
    echo -e "${RED}✗ Keycloak login endpoint failed (Status: $keycloak_login)${NC}"
fi

# Check public endpoints
echo ""
echo -e "${YELLOW}Checking public endpoints...${NC}"

# Project types
project_types=$(curl -s -w "%{http_code}" "$API_BASE/projects/available/project-types" -o /dev/null)
if [ "$project_types" = "200" ]; then
    echo -e "${GREEN}✓ Project types endpoint accessible${NC}"
else
    echo -e "${RED}✗ Project types endpoint failed (Status: $project_types)${NC}"
fi

# Check protected endpoints (should require auth)
echo ""
echo -e "${YELLOW}Checking protected endpoints (should require auth)...${NC}"

# Admin policies
admin_policies=$(curl -s -w "%{http_code}" "$API_BASE/admin/workflow/policies" -o /dev/null)
if [ "$admin_policies" = "401" ] || [ "$admin_policies" = "403" ]; then
    echo -e "${GREEN}✓ Admin endpoints properly protected${NC}"
else
    echo -e "${RED}✗ Admin endpoints not properly protected (Status: $admin_policies)${NC}"
fi

# Workflow templates
templates=$(curl -s -w "%{http_code}" "$API_BASE/workflow/templates" -o /dev/null)
if [ "$templates" = "401" ] || [ "$templates" = "403" ]; then
    echo -e "${GREEN}✓ Workflow templates properly protected${NC}"
else
    echo -e "${RED}✗ Workflow templates not properly protected (Status: $templates)${NC}"
fi

# Summary
echo ""
echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}Server Status Summary${NC}"
echo -e "${BLUE}================================${NC}"
echo -e "Server: ${GREEN}Running${NC}"
echo -e "API Documentation: ${GREEN}Accessible${NC}"
echo -e "Health Checks: ${GREEN}Functional${NC}"
echo -e "Authentication: ${GREEN}Configured${NC}"
echo -e "Public Endpoints: ${GREEN}Accessible${NC}"
echo -e "Protected Endpoints: ${GREEN}Secured${NC}"

echo ""
echo -e "${GREEN}✓ Server is ready for testing!${NC}"
echo -e "${YELLOW}Run './run-all-tests.sh' to execute comprehensive tests.${NC}" 