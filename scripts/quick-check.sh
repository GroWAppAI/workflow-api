#!/bin/bash

# Quick CI/CD Pre-check Script
# Run this before pushing to catch common issues

set -e

echo "🔍 Quick CI/CD Pre-check..."
echo "============================"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_status() {
    local status=$1
    local message=$2
    if [ "$status" = "PASS" ]; then
        echo -e "${GREEN}✅ $message${NC}"
    elif [ "$status" = "FAIL" ]; then
        echo -e "${RED}❌ $message${NC}"
    elif [ "$status" = "WARN" ]; then
        echo -e "${YELLOW}⚠️  $message${NC}"
    fi
}

# Check for uncommitted changes
echo "📝 Checking for uncommitted changes..."
if [ -n "$(git status --porcelain)" ]; then
    print_status "WARN" "You have uncommitted changes"
    git status --short
else
    print_status "PASS" "No uncommitted changes"
fi

# Check TypeScript compilation
echo ""
echo "🔍 Checking TypeScript compilation..."
if npm run type-check >/dev/null 2>&1; then
    print_status "PASS" "TypeScript compilation successful"
else
    print_status "FAIL" "TypeScript compilation failed"
    echo "Run: npm run type-check"
    exit 1
fi

# Check ESLint
echo ""
echo "🔍 Checking ESLint..."
if npm run lint >/dev/null 2>&1; then
    print_status "PASS" "ESLint passed"
else
    print_status "WARN" "ESLint has warnings"
    echo "Run: npm run lint"
fi

# Check if tests pass
echo ""
echo "🧪 Checking tests..."
if npm run test:unit >/dev/null 2>&1; then
    print_status "PASS" "Unit tests pass"
else
    print_status "FAIL" "Unit tests fail"
    echo "Run: npm run test:unit"
    exit 1
fi

# Check build
echo ""
echo "🏗️  Checking build..."
if npm run build >/dev/null 2>&1; then
    print_status "PASS" "Build successful"
else
    print_status "FAIL" "Build failed"
    echo "Run: npm run build"
    exit 1
fi

echo ""
echo "🎉 Quick check complete!"
echo "💡 If all checks pass, you're ready to push!" 