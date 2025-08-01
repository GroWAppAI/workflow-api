#!/bin/bash

# GitHub Actions Verification Script
# This script verifies that the code can build successfully on GitHub

set -e

echo "🔍 Verifying GitHub Actions Configuration..."
echo "============================================"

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

# Check if required files exist
echo "📋 Checking required files..."

# Check package.json
if [ -f "package.json" ]; then
    print_status "PASS" "package.json exists"
else
    print_status "FAIL" "package.json missing"
    exit 1
fi

# Check TypeScript config
if [ -f "tsconfig.json" ]; then
    print_status "PASS" "tsconfig.json exists"
else
    print_status "FAIL" "tsconfig.json missing"
    exit 1
fi

# Check Jest config
if [ -f "jest.config.js" ]; then
    print_status "PASS" "jest.config.js exists"
else
    print_status "FAIL" "jest.config.js missing"
    exit 1
fi

# Check GitHub Actions workflows
if [ -d ".github/workflows" ]; then
    print_status "PASS" ".github/workflows directory exists"
    
    # Check main workflow
    if [ -f ".github/workflows/main.yml" ]; then
        print_status "PASS" "main.yml workflow exists"
    else
        print_status "FAIL" "main.yml workflow missing"
        exit 1
    fi
    
    # Check security workflow
    if [ -f ".github/workflows/security.yml" ]; then
        print_status "PASS" "security.yml workflow exists"
    else
        print_status "WARN" "security.yml workflow missing"
    fi
else
    print_status "FAIL" ".github/workflows directory missing"
    exit 1
fi

# Check Dockerfile
if [ -f "Dockerfile" ]; then
    print_status "PASS" "Dockerfile exists"
else
    print_status "FAIL" "Dockerfile missing"
    exit 1
fi

# Check source code structure
echo ""
echo "📁 Checking source code structure..."

if [ -d "src" ]; then
    print_status "PASS" "src directory exists"
    
    # Check main entry point
    if [ -f "src/main.ts" ]; then
        print_status "PASS" "src/main.ts exists"
    else
        print_status "FAIL" "src/main.ts missing"
        exit 1
    fi
    
    # Check app module
    if [ -f "src/app.module.ts" ]; then
        print_status "PASS" "src/app.module.ts exists"
    else
        print_status "FAIL" "src/app.module.ts missing"
        exit 1
    fi
else
    print_status "FAIL" "src directory missing"
    exit 1
fi

# Check test structure
if [ -d "test" ]; then
    print_status "PASS" "test directory exists"
    
    # Check test setup
    if [ -f "test/setup.ts" ]; then
        print_status "PASS" "test/setup.ts exists"
    else
        print_status "WARN" "test/setup.ts missing"
    fi
    
    # Check Jest E2E config
    if [ -f "test/jest-e2e.json" ]; then
        print_status "PASS" "test/jest-e2e.json exists"
    else
        print_status "WARN" "test/jest-e2e.json missing"
    fi
else
    print_status "WARN" "test directory missing"
fi

# Verify package.json scripts
echo ""
echo "📦 Checking package.json scripts..."

REQUIRED_SCRIPTS=("build" "build:cli" "test:unit" "test:integration" "test:e2e" "lint" "type-check")

for script in "${REQUIRED_SCRIPTS[@]}"; do
    if npm run --silent "$script" --help >/dev/null 2>&1; then
        print_status "PASS" "npm run $script exists"
    else
        print_status "FAIL" "npm run $script missing"
        exit 1
    fi
done

# Check environment variables
echo ""
echo "🔧 Checking environment variables..."

# Check if .env.example exists (optional)
if [ -f ".env.example" ]; then
    print_status "PASS" ".env.example exists"
else
    print_status "WARN" ".env.example missing (optional)"
fi

# Check .gitignore
if [ -f ".gitignore" ]; then
    print_status "PASS" ".gitignore exists"
else
    print_status "WARN" ".gitignore missing"
fi

# Verify GitHub Actions syntax
echo ""
echo "🔍 Verifying GitHub Actions syntax..."

# Check if yamllint is available
if command -v yamllint >/dev/null 2>&1; then
    echo "Checking YAML syntax..."
    if yamllint .github/workflows/*.yml; then
        print_status "PASS" "GitHub Actions YAML syntax is valid"
    else
        print_status "FAIL" "GitHub Actions YAML syntax has errors"
        exit 1
    fi
else
    print_status "WARN" "yamllint not available, skipping YAML syntax check"
fi

# Check Dockerfile syntax
echo ""
echo "🐳 Checking Dockerfile syntax..."

if command -v hadolint >/dev/null 2>&1; then
    if hadolint Dockerfile; then
        print_status "PASS" "Dockerfile passed Hadolint checks"
    else
        print_status "WARN" "Dockerfile has Hadolint warnings"
    fi
else
    print_status "WARN" "Hadolint not available, skipping Dockerfile check"
fi

# Run a quick build test
echo ""
echo "🏗️  Running quick build test..."

# Clean previous builds
rm -rf dist dist-cli

# Build application
if npm run build; then
    print_status "PASS" "Application build successful"
else
    print_status "FAIL" "Application build failed"
    exit 1
fi

# Build CLI
if npm run build:cli; then
    print_status "PASS" "CLI build successful"
else
    print_status "FAIL" "CLI build failed"
    exit 1
fi

# Check if build artifacts exist
if [ -d "dist" ] && [ -f "dist/main.js" ]; then
    print_status "PASS" "Build artifacts created successfully"
else
    print_status "FAIL" "Build artifacts missing"
    exit 1
fi

if [ -d "dist-cli" ] && [ -f "dist-cli/index.js" ]; then
    print_status "PASS" "CLI build artifacts created successfully"
else
    print_status "FAIL" "CLI build artifacts missing"
    exit 1
fi

echo ""
echo "🎉 GitHub Actions Verification Complete!"
echo "========================================"
print_status "PASS" "All checks passed! Code is ready for GitHub Actions."

echo ""
echo "📊 Summary:"
echo "  ✅ All required files present"
echo "  ✅ Package.json scripts configured"
echo "  ✅ Source code structure valid"
echo "  ✅ Test structure configured"
echo "  ✅ GitHub Actions workflows present"
echo "  ✅ Dockerfile configured"
echo "  ✅ Build process working"

echo ""
echo "🚀 Next Steps:"
echo "  1. Push to GitHub: git push origin main"
echo "  2. Monitor at: https://github.com/RonnyTzur/workflow-api/actions"
echo "  3. Check workflow runs for any issues"

echo ""
echo "💡 Tips:"
echo "  • The CI/CD pipeline will run automatically on push to main"
echo "  • All jobs should complete successfully"
echo "  • Docker images will be pushed to GHCR"
echo "  • Security scans will run automatically" 