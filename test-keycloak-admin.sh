#!/bin/bash

# Test Keycloak Admin Access
KEYCLOAK_URL="https://keycloak.getapp.sh"
ADMIN_USERNAME="kc_admin"
ADMIN_PASSWORD="rnuz+gEc-+7Kgsqm"

echo "🔐 Testing Keycloak Admin Access"
echo "================================"
echo ""

echo "🔍 Testing connection to Keycloak..."
RESPONSE=$(curl -s -I "${KEYCLOAK_URL}/auth/realms/master")
if [ $? -eq 0 ]; then
    echo "✅ Keycloak is accessible"
else
    echo "❌ Cannot connect to Keycloak"
    exit 1
fi

echo ""
echo "🔑 Testing admin credentials in master realm..."
MASTER_RESPONSE=$(curl -s -X POST \
    "${KEYCLOAK_URL}/auth/realms/master/protocol/openid-connect/token" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "grant_type=password&client_id=admin-cli&username=${ADMIN_USERNAME}&password=${ADMIN_PASSWORD}")

echo "Master realm response: $MASTER_RESPONSE"

echo ""
echo "🔑 Testing admin credentials in getapp realm..."
GETAPP_RESPONSE=$(curl -s -X POST \
    "${KEYCLOAK_URL}/auth/realms/getapp/protocol/openid-connect/token" \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "grant_type=password&client_id=admin-cli&username=${ADMIN_USERNAME}&password=${ADMIN_PASSWORD}")

echo "GetApp realm response: $GETAPP_RESPONSE"

echo ""
echo "🔍 Available realms..."
REALMS_RESPONSE=$(curl -s "${KEYCLOAK_URL}/auth/realms")
echo "Realms: $REALMS_RESPONSE" 