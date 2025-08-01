#!/bin/bash

# Dockerfile Hadolint Check and Fix Script
# This script checks for Hadolint issues and provides fixes

set -e

echo "🔍 Checking Dockerfile with Hadolint..."
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# Check if hadolint is installed
if ! command -v hadolint >/dev/null 2>&1; then
    echo "📦 Installing Hadolint..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        brew install hadolint
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        curl -sSfL https://raw.githubusercontent.com/hadolint/hadolint/master/install.sh | sh -s -- -b /usr/local/bin
    else
        echo "❌ Unsupported OS. Please install Hadolint manually."
        exit 1
    fi
fi

# Run Hadolint check
echo ""
echo "🔍 Running Hadolint check..."
if hadolint Dockerfile; then
    print_status "PASS" "Dockerfile passed Hadolint checks"
else
    print_status "FAIL" "Dockerfile has Hadolint issues"
    echo ""
    echo "🔧 Common Hadolint fixes:"
    echo "   • Use specific base image tags (e.g., node:18-alpine instead of node:alpine)"
    echo "   • Combine RUN commands to reduce layers"
    echo "   • Use COPY instead of ADD unless you need tar extraction"
    echo "   • Set proper ownership and permissions"
    echo "   • Use multi-stage builds efficiently"
    echo ""
    echo "📋 Running detailed analysis..."
    hadolint Dockerfile --format json | jq -r '.[] | "\(.level): \(.message) at line \(.line)"' 2>/dev/null || hadolint Dockerfile
fi

echo ""
echo "💡 Tips for Dockerfile best practices:"
echo "   • Use multi-stage builds to reduce final image size"
echo "   • Copy package.json first to leverage Docker layer caching"
echo "   • Use .dockerignore to exclude unnecessary files"
echo "   • Set proper user permissions for security"
echo "   • Use specific base image tags for reproducibility" 