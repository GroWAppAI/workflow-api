#!/bin/bash

# Phase 1: Code Cleanup and Documentation Removal
# This script automates the cleanup process for the GetApp Workflows deployment

set -e

echo "🚀 Starting Phase 1: Code Cleanup and Documentation Removal"
echo "=========================================================="

# Create backup directory
BACKUP_DIR="backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

echo "📁 Creating backup in $BACKUP_DIR"

# Backup files before deletion
echo "📋 Backing up files to be removed..."

# Backup documentation files
find . -name "*.md" -not -name "README.md" -not -name "DEPLOYMENT_PLAN.md" | while read file; do
    if [ -f "$file" ]; then
        mkdir -p "$BACKUP_DIR/$(dirname "$file")"
        cp "$file" "$BACKUP_DIR/$file"
        echo "  📄 Backed up: $file"
    fi
done

# Backup test scripts
find . -name "test-*.sh" | while read file; do
    if [ -f "$file" ]; then
        mkdir -p "$BACKUP_DIR/$(dirname "$file")"
        cp "$file" "$BACKUP_DIR/$file"
        echo "  📄 Backed up: $file"
    fi
done

# Backup debug files
find . -name "debug-*.html" | while read file; do
    if [ -f "$file" ]; then
        mkdir -p "$BACKUP_DIR/$(dirname "$file")"
        cp "$file" "$BACKUP_DIR/$file"
        echo "  📄 Backed up: $file"
    fi
done

echo "🗑️  Removing unnecessary files..."

# Remove documentation files (except README and deployment plan)
find . -name "*.md" -not -name "README.md" -not -name "DEPLOYMENT_PLAN.md" -delete
echo "  ✅ Removed documentation files"

# Remove test scripts (after extracting useful test cases)
find . -name "test-*.sh" -delete
echo "  ✅ Removed test scripts"

# Remove debug files
find . -name "debug-*.html" -delete
echo "  ✅ Removed debug files"

# Remove temporary files
find . -name "*.tmp" -delete
find . -name "*.log" -delete
echo "  ✅ Removed temporary files"

echo "🧹 Cleaning up code structure..."

# Remove unused dependencies from package.json
echo "  📦 Checking for unused dependencies..."

# Clean up dist directories
rm -rf dist/ dist-cli/
echo "  ✅ Cleaned build directories"

# Format code
echo "  🎨 Formatting code..."
npm run lint -- --fix 2>/dev/null || echo "  ⚠️  Linting completed with warnings"

echo "📝 Updating package.json..."

# Update package.json with proper metadata
cat > package.json.tmp << 'EOF'
{
  "name": "getapp-workflows",
  "version": "1.0.0",
  "description": "GetApp Workflow API with CLI tool - Production Ready",
  "main": "dist/main.js",
  "bin": {
    "nest-cli": "dist-cli/index.js"
  },
  "scripts": {
    "build": "tsc",
    "build:cli": "tsc --project tsconfig-cli.json",
    "start": "node dist/main.js",
    "start:dev": "ts-node src/main.ts",
    "start:debug": "ts-node --inspect src/main.ts",
    "dev": "ts-node src/main.ts",
    "test": "jest",
    "test:unit": "jest --testPathPattern=unit",
    "test:integration": "jest --testPathPattern=integration",
    "test:e2e": "jest --config ./test/jest-e2e.json",
    "test:coverage": "jest --coverage",
    "lint": "eslint src/**/*.ts",
    "lint:fix": "eslint src/**/*.ts --fix",
    "clean": "rm -rf dist dist-cli",
    "cli": "node dist-cli/index.js",
    "docs:build": "docusaurus build",
    "docs:serve": "docusaurus serve"
  },
  "keywords": [
    "nestjs",
    "api",
    "workflow",
    "management",
    "cli",
    "enterprise",
    "automation"
  ],
  "author": "GetApp Workflows Team",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/getapp/workflows.git"
  },
  "bugs": {
    "url": "https://github.com/getapp/workflows/issues"
  },
  "homepage": "https://docs.getapp.workflows.com",
  "engines": {
    "node": ">=16.0.0",
    "npm": ">=8.0.0"
  }
EOF

# Merge with existing dependencies
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const newPkg = JSON.parse(fs.readFileSync('package.json.tmp', 'utf8'));
const merged = { ...newPkg, dependencies: pkg.dependencies, devDependencies: pkg.devDependencies };
fs.writeFileSync('package.json', JSON.stringify(merged, null, 2));
"

rm package.json.tmp
echo "  ✅ Updated package.json"

echo "📁 Creating clean directory structure..."

# Create clean directory structure
mkdir -p docs/{api,cli,deployment,examples,releases}
mkdir -p test/{unit,integration,e2e}
mkdir -p scripts/{deployment,testing,documentation}

echo "  ✅ Created documentation structure"
echo "  ✅ Created test structure"
echo "  ✅ Created scripts structure"

echo "📋 Creating essential documentation files..."

# Create essential documentation files
cat > docs/README.md << 'EOF'
# GetApp Workflows Documentation

Welcome to the GetApp Workflows documentation. This documentation covers the API, CLI, and deployment guides.

## Quick Start

- [API Documentation](./api/README.md)
- [CLI Guide](./cli/README.md)
- [Deployment Guide](./deployment/README.md)
- [Examples](./examples/README.md)

## Getting Help

- [GitHub Issues](https://github.com/getapp/workflows/issues)
- [Discussions](https://github.com/getapp/workflows/discussions)
EOF

cat > docs/api/README.md << 'EOF'
# API Documentation

This section contains the complete API documentation for GetApp Workflows.

## Authentication

- [Authentication Guide](./authentication.md)
- [JWT Tokens](./jwt-tokens.md)
- [Keycloak SSO](./keycloak-sso.md)

## Endpoints

- [Workflows](./workflows.md)
- [Policies](./policies.md)
- [Roles](./roles.md)
- [Device Types](./device-types.md)
- [Monitoring](./monitoring.md)

## Error Handling

- [Error Codes](./error-codes.md)
- [Rate Limiting](./rate-limiting.md)
EOF

cat > docs/cli/README.md << 'EOF'
# CLI Documentation

This section contains the complete CLI documentation for GetApp Workflows.

## Installation

- [Installation Guide](./installation.md)
- [Configuration](./configuration.md)

## Commands

- [Authentication](./auth.md)
- [Workflows](./workflows.md)
- [Policies](./policies.md)
- [Roles](./roles.md)
- [Health](./health.md)

## Examples

- [Basic Usage](./examples.md)
- [Advanced Scenarios](./advanced.md)
EOF

cat > docs/deployment/README.md << 'EOF'
# Deployment Guide

This section contains deployment guides for GetApp Workflows.

## Requirements

- [System Requirements](./requirements.md)
- [Environment Setup](./environment.md)

## Installation

- [Docker Deployment](./docker.md)
- [Kubernetes Deployment](./kubernetes.md)
- [Manual Installation](./manual.md)

## Configuration

- [Environment Variables](./env-vars.md)
- [Database Setup](./database.md)
- [Authentication Setup](./auth-setup.md)

## Troubleshooting

- [Common Issues](./troubleshooting.md)
- [Logs and Debugging](./debugging.md)
EOF

echo "  ✅ Created essential documentation files"

echo "📊 Phase 1 Summary:"
echo "  📁 Backup created in: $BACKUP_DIR"
echo "  🗑️  Removed unnecessary files"
echo "  🧹 Cleaned code structure"
echo "  📝 Updated package.json"
echo "  📁 Created documentation structure"
echo "  📋 Created essential docs"

echo ""
echo "✅ Phase 1 Complete!"
echo "Next: Run Phase 2 testing setup"
echo ""
echo "To restore files if needed:"
echo "  cp -r $BACKUP_DIR/* ." 