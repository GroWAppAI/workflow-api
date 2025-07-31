#!/bin/bash

# Master Deployment Script for GetApp Workflows
# This script orchestrates all three phases of the deployment process

set -e

echo "🚀 GetApp Workflows - Complete Deployment Process"
echo "================================================"
echo ""
echo "This script will execute all three phases:"
echo "1. Phase 1: Code Cleanup and Documentation Removal"
echo "2. Phase 2: Comprehensive Testing Suite Setup"
echo "3. Phase 3: Documentation and Deployment Site Setup"
echo ""

# Check if running in correct directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: This script must be run from the project root directory"
    echo "   Current directory: $(pwd)"
    echo "   Expected: Directory containing package.json"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Error: Node.js 16 or higher is required"
    echo "   Current version: $(node --version)"
    echo "   Please upgrade Node.js and try again"
    exit 1
fi

echo "✅ Environment check passed"
echo "   Node.js version: $(node --version)"
echo "   NPM version: $(npm --version)"
echo ""

# Function to run a phase
run_phase() {
    local phase_name="$1"
    local script_path="$2"
    
    echo "🔄 Starting $phase_name..."
    echo "=================================="
    
    if [ -f "$script_path" ]; then
        chmod +x "$script_path"
        if "$script_path"; then
            echo "✅ $phase_name completed successfully"
        else
            echo "❌ $phase_name failed"
            exit 1
        fi
    else
        echo "❌ Error: Script not found: $script_path"
        exit 1
    fi
    
    echo ""
}

# Function to show progress
show_progress() {
    local current="$1"
    local total="$2"
    local phase="$3"
    
    echo "📊 Progress: $current/$total phases completed"
    echo "🎯 Current phase: $phase"
    echo ""
}

# Phase 1: Code Cleanup
echo "📋 Phase 1: Code Cleanup and Documentation Removal"
echo "--------------------------------------------------"
run_phase "Phase 1: Code Cleanup" "scripts/phase1-cleanup.sh"
show_progress 1 3 "Phase 2: Testing Setup"

# Phase 2: Testing Setup
echo "📋 Phase 2: Comprehensive Testing Suite Setup"
echo "---------------------------------------------"
run_phase "Phase 2: Testing Setup" "scripts/phase2-testing-setup.sh"
show_progress 2 3 "Phase 3: Documentation Setup"

# Phase 3: Documentation Setup
echo "📋 Phase 3: Documentation and Deployment Site Setup"
echo "--------------------------------------------------"
run_phase "Phase 3: Documentation Setup" "scripts/phase3-documentation-setup.sh"
show_progress 3 3 "Complete"

echo "🎉 All phases completed successfully!"
echo "====================================="
echo ""
echo "📊 Deployment Summary:"
echo "  ✅ Phase 1: Code cleanup and organization"
echo "  ✅ Phase 2: Comprehensive testing suite"
echo "  ✅ Phase 3: Documentation and deployment site"
echo ""
echo "🚀 Next Steps:"
echo "  1. Review the cleaned codebase"
echo "  2. Run tests: npm run test:all"
echo "  3. Build documentation: npm run docs:build"
echo "  4. Serve documentation: npm run docs:serve"
echo "  5. Deploy to production"
echo ""
echo "📚 Available Commands:"
echo "  npm run test:unit        # Run unit tests"
echo "  npm run test:integration # Run integration tests"
echo "  npm run test:e2e         # Run E2E tests"
echo "  npm run test:performance # Run performance tests"
echo "  npm run test:all         # Run all tests"
echo "  npm run docs:build       # Build documentation"
echo "  npm run docs:serve       # Serve documentation"
echo "  npm run docs:update-api  # Update API documentation"
echo ""
echo "📁 Project Structure:"
echo "  ├── src/                 # Source code"
echo "  ├── test/                # Test files"
echo "  │   ├── unit/           # Unit tests"
echo "  │   ├── integration/    # Integration tests"
echo "  │   ├── e2e/           # E2E tests"
echo "  │   └── performance/   # Performance tests"
echo "  ├── docs-site/          # Documentation site"
echo "  ├── docs/               # Built documentation"
echo "  └── scripts/            # Deployment scripts"
echo ""
echo "🔗 Useful Links:"
echo "  📖 Documentation: http://localhost:3000 (when served)"
echo "  🧪 Test Coverage: coverage/lcov-report/index.html"
echo "  📊 API Docs: docs/api/index.html"
echo ""
echo "✅ Deployment process completed successfully!" 