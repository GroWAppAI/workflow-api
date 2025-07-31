#!/bin/bash

echo "=== PHASE 4 AUTHENTICATION TESTING SCRIPT ==="
echo ""

# Test 1: Security & Audit APIs
echo "🔒 TESTING SECURITY & AUDIT APIs:"
echo "1. Security Events (should be protected):"
curl -X GET http://localhost:3000/api/api/logs/security/events \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json"
echo ""
echo "2. Failed Security Attempts (should be protected):"
curl -X GET http://localhost:3000/api/api/logs/security/failed-attempts \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json"
echo ""

# Test 2: Webhook APIs
echo "🔗 TESTING WEBHOOK APIs:"
echo "1. Webhook Validation (should be protected):"
curl -X POST http://localhost:3000/api/api/webhooks/validate \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://httpbin.org/post","method":"POST"}'
echo ""
echo "2. Webhook Health Check (should be protected):"
curl -X POST http://localhost:3000/api/api/webhooks/health-check \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://httpbin.org/post"}'
echo ""

# Test 3: Instance Management APIs
echo "⚙️ TESTING INSTANCE MANAGEMENT APIs:"
echo "1. Bulk Start (should be protected):"
curl -X POST http://localhost:3000/api/api/instances/bulk/start \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json" \
  -d '{"instanceIds":["550e8400-e29b-41d4-a716-446655440000"]}'
echo ""
echo "2. Bulk Cancel (should be protected):"
curl -X POST http://localhost:3000/api/api/instances/bulk/cancel \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json" \
  -d '{"instanceIds":["550e8400-e29b-41d4-a716-446655440000"]}'
echo ""
echo "3. Step Assignment (should be protected):"
curl -X POST http://localhost:3000/api/api/instances/550e8400-e29b-41d4-a716-446655440000/steps/550e8400-e29b-41d4-a716-446655440001/assign \
  -H "Authorization: Bearer test-token" \
  -H "Content-Type: application/json" \
  -d '{"assignedTo":"test-user","role":"developer"}'
echo ""

echo "✅ AUTHENTICATION TESTING COMPLETE!" 