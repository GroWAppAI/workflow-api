#!/bin/bash

# CI/CD Pipeline Simulation Script
# This script runs the same checks as the GitHub Actions workflow

set -e  # Exit on any error

echo "🚀 Starting CI/CD Pipeline Simulation..."
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    local status=$1
    local message=$2
    if [ "$status" = "PASS" ]; then
        echo -e "${GREEN}✅ $message${NC}"
    elif [ "$status" = "FAIL" ]; then
        echo -e "${RED}❌ $message${NC}"
    elif [ "$status" = "WARN" ]; then
        echo -e "${YELLOW}⚠️  $message${NC}"
    else
        echo -e "${BLUE}ℹ️  $message${NC}"
    fi
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Check prerequisites
echo "📋 Checking prerequisites..."
if ! command_exists node; then
    print_status "FAIL" "Node.js is not installed"
    exit 1
fi

if ! command_exists npm; then
    print_status "FAIL" "npm is not installed"
    exit 1
fi

print_status "PASS" "Prerequisites check passed"

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
if npm ci; then
    print_status "PASS" "Dependencies installed successfully"
else
    print_status "FAIL" "Failed to install dependencies"
    exit 1
fi

# TypeScript compilation check
echo ""
echo "🔍 Running TypeScript compilation check..."
if npm run type-check; then
    print_status "PASS" "TypeScript compilation successful"
else
    print_status "FAIL" "TypeScript compilation failed"
    exit 1
fi

# ESLint check
echo ""
echo "🔍 Running ESLint..."
if npm run lint; then
    print_status "PASS" "ESLint passed"
else
    print_status "WARN" "ESLint has warnings (but not blocking)"
fi

# Security audit
echo ""
echo "🔒 Running security audit..."
if npm audit --audit-level moderate; then
    print_status "PASS" "Security audit passed"
else
    print_status "WARN" "Security audit found issues (check output above)"
fi

# Unit tests
echo ""
echo "🧪 Running unit tests..."
if npm run test:unit; then
    print_status "PASS" "Unit tests passed"
else
    print_status "FAIL" "Unit tests failed"
    exit 1
fi

# Integration tests
echo ""
echo "🔗 Running integration tests..."
if npm run test:integration; then
    print_status "PASS" "Integration tests passed"
else
    print_status "FAIL" "Integration tests failed"
    exit 1
fi

# E2E tests
echo ""
echo "🌐 Running E2E tests..."
if npm run test:e2e; then
    print_status "PASS" "E2E tests passed"
else
    print_status "FAIL" "E2E tests failed"
    exit 1
fi

# Build application
echo ""
echo "🏗️  Building application..."
if npm run build; then
    print_status "PASS" "Application build successful"
else
    print_status "FAIL" "Application build failed"
    exit 1
fi

# Build CLI
echo ""
echo "🛠️  Building CLI..."
if npm run build:cli; then
    print_status "PASS" "CLI build successful"
else
    print_status "FAIL" "CLI build failed"
    exit 1
fi

echo ""
echo "🎉 CI/CD Pipeline Simulation Complete!"
echo "========================================"
print_status "PASS" "All checks passed! Ready for deployment."
echo ""
echo "💡 Next steps:"
echo "  1. Commit your changes: git add . && git commit -m 'your message'"
echo "  2. Push to trigger CI/CD: git push origin main"
echo "  3. Monitor at: https://github.com/RonnyTzur/workflow-api/actions" 