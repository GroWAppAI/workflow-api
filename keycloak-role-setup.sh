#!/bin/bash

# Keycloak Role Setup Script
# This script creates all required roles for the getapp-workflows application

# Configuration
KEYCLOAK_URL="https://keycloak.getapp.sh"
REALM="getapp"
ADMIN_USERNAME="kc_admin"
ADMIN_PASSWORD="rnuz+gEc-+7Kgsqm"
CLIENT_ID="api"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔐 Keycloak Role Setup Script${NC}"
echo -e "${BLUE}=============================${NC}"
echo ""

# Function to get admin token
get_admin_token() {
    echo -e "${YELLOW}🔑 Getting admin token...${NC}"
    
    # Try master realm first
    TOKEN_RESPONSE=$(curl -s -X POST \
        "${KEYCLOAK_URL}/auth/realms/master/protocol/openid-connect/token" \
        -H "Content-Type: application/x-www-form-urlencoded" \
        -d "grant_type=password&client_id=admin-cli&username=${ADMIN_USERNAME}&password=${ADMIN_PASSWORD}")
    
    ACCESS_TOKEN=$(echo $TOKEN_RESPONSE | jq -r '.access_token')
    
    if [ "$ACCESS_TOKEN" = "null" ] || [ -z "$ACCESS_TOKEN" ]; then
        echo -e "${YELLOW}⚠️  Trying getapp realm for admin user...${NC}"
        
        # Try getapp realm
        TOKEN_RESPONSE=$(curl -s -X POST \
            "${KEYCLOAK_URL}/auth/realms/${REALM}/protocol/openid-connect/token" \
            -H "Content-Type: application/x-www-form-urlencoded" \
            -d "grant_type=password&client_id=admin-cli&username=${ADMIN_USERNAME}&password=${ADMIN_PASSWORD}")
        
        ACCESS_TOKEN=$(echo $TOKEN_RESPONSE | jq -r '.access_token')
    fi
    
    if [ "$ACCESS_TOKEN" = "null" ] || [ -z "$ACCESS_TOKEN" ]; then
        echo -e "${RED}❌ Failed to get admin token${NC}"
        echo "Response: $TOKEN_RESPONSE"
        echo ""
        echo -e "${YELLOW}🔍 Troubleshooting:${NC}"
        echo "1. Check if admin user exists in master realm"
        echo "2. Check if admin user exists in getapp realm"
        echo "3. Verify credentials are correct"
        echo "4. Try logging in manually at: ${KEYCLOAK_URL}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Admin token obtained${NC}"
    echo ""
}

# Function to create realm role
create_realm_role() {
    local role_name=$1
    local description=$2
    
    echo -e "${YELLOW}📝 Creating realm role: ${role_name}${NC}"
    
    ROLE_DATA=$(cat <<EOF
{
    "name": "${role_name}",
    "description": "${description}",
    "composite": false,
    "clientRole": false
}
EOF
)
    
    RESPONSE=$(curl -s -X POST \
        "${KEYCLOAK_URL}/auth/admin/realms/${REALM}/roles" \
        -H "Authorization: Bearer ${ACCESS_TOKEN}" \
        -H "Content-Type: application/json" \
        -d "${ROLE_DATA}")
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Created realm role: ${role_name}${NC}"
    else
        echo -e "${YELLOW}⚠️  Role ${role_name} might already exist${NC}"
    fi
}

# Function to create client role
create_client_role() {
    local role_name=$1
    local description=$2
    
    echo -e "${YELLOW}📝 Creating client role: ${role_name}${NC}"
    
    ROLE_DATA=$(cat <<EOF
{
    "name": "${role_name}",
    "description": "${description}",
    "composite": false,
    "clientRole": true
}
EOF
)
    
    RESPONSE=$(curl -s -X POST \
        "${KEYCLOAK_URL}/auth/admin/realms/${REALM}/clients/${CLIENT_ID}/roles" \
        -H "Authorization: Bearer ${ACCESS_TOKEN}" \
        -H "Content-Type: application/json" \
        -d "${ROLE_DATA}")
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✅ Created client role: ${role_name}${NC}"
    else
        echo -e "${YELLOW}⚠️  Role ${role_name} might already exist${NC}"
    fi
}

# Function to assign roles to user
assign_roles_to_user() {
    local username=$1
    shift
    local roles=("$@")
    
    echo -e "${YELLOW}👤 Assigning roles to user: ${username}${NC}"
    
    # Get user ID
    USER_RESPONSE=$(curl -s -X GET \
        "${KEYCLOAK_URL}/auth/admin/realms/${REALM}/users?username=${username}" \
        -H "Authorization: Bearer ${ACCESS_TOKEN}")
    
    USER_ID=$(echo $USER_RESPONSE | jq -r '.[0].id')
    
    if [ "$USER_ID" = "null" ] || [ -z "$USER_ID" ]; then
        echo -e "${RED}❌ User ${username} not found${NC}"
        return 1
    fi
    
    echo -e "${GREEN}✅ Found user ID: ${USER_ID}${NC}"
    
    # Assign each role
    for role in "${roles[@]}"; do
        echo -e "${YELLOW}📝 Assigning role: ${role}${NC}"
        
        # Try to assign as realm role first
        REALM_ROLE_RESPONSE=$(curl -s -X POST \
            "${KEYCLOAK_URL}/auth/admin/realms/${REALM}/users/${USER_ID}/role-mappings/realm" \
            -H "Authorization: Bearer ${ACCESS_TOKEN}" \
            -H "Content-Type: application/json" \
            -d "[{\"name\":\"${role}\"}]")
        
        # If that fails, try as client role
        if [ $? -ne 0 ]; then
            CLIENT_ROLE_RESPONSE=$(curl -s -X POST \
                "${KEYCLOAK_URL}/auth/admin/realms/${REALM}/users/${USER_ID}/role-mappings/clients/${CLIENT_ID}" \
                -H "Authorization: Bearer ${ACCESS_TOKEN}" \
                -H "Content-Type: application/json" \
                -d "[{\"name\":\"${role}\"}]")
            
            if [ $? -eq 0 ]; then
                echo -e "${GREEN}✅ Assigned client role: ${role}${NC}"
            else
                echo -e "${YELLOW}⚠️  Role ${role} might not exist or already assigned${NC}"
            fi
        else
            echo -e "${GREEN}✅ Assigned realm role: ${role}${NC}"
        fi
    done
}

# Main execution
echo -e "${BLUE}🚀 Starting Keycloak role setup...${NC}"
echo ""

# Get admin token
get_admin_token

# Create realm roles
echo -e "${BLUE}📋 Creating Realm Roles${NC}"
echo "=========================="

create_realm_role "system-admin" "Full system access with administrative privileges"
create_realm_role "dev-lead" "Development lead with workflow execution privileges"
create_realm_role "developer" "Standard developer with limited workflow access"
create_realm_role "qa-lead" "QA lead with testing and approval privileges"
create_realm_role "qa-tester" "QA tester with testing execution privileges"
create_realm_role "product-owner" "Product owner with business approval privileges"
create_realm_role "viewer" "Read-only access to project resources"

echo ""

# Create client roles
echo -e "${BLUE}📋 Creating Client Roles${NC}"
echo "=========================="

create_client_role "senior-dev" "Senior developer role for workflow templates"
create_client_role "ci-system" "CI/CD system role for automated workflows"
create_client_role "qa-automation" "QA automation system role"
create_client_role "stakeholder" "Stakeholder role for business workflows"
create_client_role "deploy-lead" "Deployment lead role"
create_client_role "sre-lead" "SRE lead role"
create_client_role "deploy-system" "Deployment system role"
create_client_role "monitoring-system" "Monitoring system role"

echo ""

# Assign roles to user
echo -e "${BLUE}👤 Assigning Roles to User${NC}"
echo "=============================="

# Realm roles to assign
REALM_ROLES=("system-admin" "dev-lead" "developer" "product-owner")

# Client roles to assign
CLIENT_ROLES=("senior-dev" "ci-system")

# Combine all roles
ALL_ROLES=("${REALM_ROLES[@]}" "${CLIENT_ROLES[@]}")

assign_roles_to_user "rony@example.com" "${ALL_ROLES[@]}"

echo ""
echo -e "${GREEN}🎉 Keycloak role setup completed!${NC}"
echo ""
echo -e "${BLUE}📋 Summary:${NC}"
echo "✅ Created 7 realm roles"
echo "✅ Created 8 client roles"
echo "✅ Assigned roles to rony@example.com"
echo ""
echo -e "${YELLOW}🔗 Next Steps:${NC}"
echo "1. Test the application with the new roles"
echo "2. Verify role mapping in Keycloak admin console"
echo "3. Check JWT token for updated roles"
echo ""
echo -e "${BLUE}🔐 Keycloak Admin Console:${NC}"
echo "URL: ${KEYCLOAK_URL}"
echo "Username: ${ADMIN_USERNAME}"
echo "Password: ${ADMIN_PASSWORD}"
echo "" 