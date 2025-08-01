# CI/CD Pipeline Troubleshooting Guide

## 🚨 Common CI/CD Errors & Fixes

### **1. TypeScript Compilation Errors**

**Error Pattern:**
```
error TS2307: Cannot find module '...'
error TS2339: Property '...' does not exist on type '...'
```

**Quick Fix:**
```bash
# Check TypeScript compilation
npm run type-check

# Fix import issues
npm run lint:fix

# Rebuild
npm run build
```

### **2. ESLint Warnings/Errors**

**Error Pattern:**
```
warning 'variable' is defined but never used
error 'variable' is assigned a value but never used
```

**Quick Fix:**
```bash
# Check ESLint issues
npm run lint

# Auto-fix what's possible
npm run lint:fix

# For unused variables, prefix with underscore:
# const _unusedVariable = value;
```

### **3. Test Failures**

**Error Pattern:**
```
FAIL test/unit/app.spec.ts
FAIL test/integration/app.integration.spec.ts
FAIL test/app.e2e-spec.ts
```

**Quick Fix:**
```bash
# Run specific test suites
npm run test:unit
npm run test:integration
npm run test:e2e

# Run with verbose output
npm run test:unit -- --verbose
```

### **4. Build Failures**

**Error Pattern:**
```
error TS2307: Cannot find module '...'
error TS2339: Property '...' does not exist on type '...'
```

**Quick Fix:**
```bash
# Clean and rebuild
npm run clean
npm run build
npm run build:cli
```

### **5. Dependency Issues**

**Error Pattern:**
```
npm ERR! code ENOENT
npm ERR! syscall open
npm ERR! path /.../package-lock.json
```

**Quick Fix:**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

### **6. Environment Variable Issues**

**Error Pattern:**
```
Missing environment variable: N8N_URL
Missing environment variable: JWT_SECRET
```

**Quick Fix:**
```bash
# Check required environment variables
cat .env.example 2>/dev/null || echo "No .env.example found"

# Set test environment variables
export NODE_ENV=test
export N8N_URL=http://localhost:5678
export JWT_SECRET=test-secret
```

## 🔍 **Error Detection Scripts**

### **Quick Pre-Push Check**
```bash
./scripts/quick-check.sh
```

### **Full CI/CD Simulation**
```bash
./scripts/ci-simulation.sh
```

### **Real-time Monitoring**
```bash
./scripts/monitor-ci.sh
```

## 🛠️ **Manual Error Detection**

### **1. Check TypeScript Issues**
```bash
npm run type-check
```

### **2. Check ESLint Issues**
```bash
npm run lint
```

### **3. Check Test Issues**
```bash
npm run test:unit
npm run test:integration
npm run test:e2e
```

### **4. Check Build Issues**
```bash
npm run build
npm run build:cli
```

### **5. Check Security Issues**
```bash
npm audit
npm audit --audit-level moderate
```

## 📊 **GitHub Actions Monitoring**

### **Web Interface**
- Visit: https://github.com/RonnyTzur/workflow-api/actions
- Click on the latest workflow run
- Check each job status
- View detailed logs for failed jobs

### **GitHub CLI**
```bash
# List recent runs
gh run list --limit 5

# View specific run
gh run view <run-id>

# Watch run in real-time
gh run watch <run-id>
```

## 🚀 **Proactive Error Prevention**

### **1. Pre-commit Hook**
```bash
# Add to .git/hooks/pre-commit
#!/bin/bash
./scripts/quick-check.sh
```

### **2. IDE Integration**
- Enable TypeScript checking in your IDE
- Enable ESLint in your IDE
- Enable test runner in your IDE

### **3. Local Development Workflow**
```bash
# Before making changes
git pull origin main

# During development
npm run test:watch  # Run tests in watch mode
npm run lint:watch  # Run lint in watch mode

# Before committing
./scripts/quick-check.sh
git add .
git commit -m "descriptive message"
git push origin main
```

## 🎯 **Error Resolution Workflow**

### **Step 1: Identify the Error**
```bash
# Run local simulation
./scripts/ci-simulation.sh
```

### **Step 2: Fix the Error**
- Follow the specific error patterns above
- Use the quick fixes provided
- Test locally before pushing

### **Step 3: Verify the Fix**
```bash
# Run quick check
./scripts/quick-check.sh

# Run full simulation
./scripts/ci-simulation.sh
```

### **Step 4: Push and Monitor**
```bash
git add .
git commit -m "fix: describe the fix"
git push origin main

# Monitor the pipeline
./scripts/monitor-ci.sh
```

## 📈 **Performance Monitoring**

### **Build Time Optimization**
```bash
# Check build times
time npm run build
time npm run build:cli

# Check test times
time npm run test:unit
time npm run test:integration
time npm run test:e2e
```

### **Dependency Analysis**
```bash
# Check bundle size
npm run build
du -sh dist/

# Check dependencies
npm ls --depth=0
```

## 🔧 **Advanced Troubleshooting**

### **Debugging Test Failures**
```bash
# Run tests with debug output
npm run test:unit -- --verbose --detectOpenHandles

# Run specific test file
npm run test:unit -- --testPathPattern=app.spec.ts
```

### **Debugging Build Issues**
```bash
# Run TypeScript with more verbose output
npx tsc --listFiles

# Check for circular dependencies
npx madge --circular src/
```

### **Debugging ESLint Issues**
```bash
# Run ESLint with debug output
npx eslint src/ --debug

# Check specific file
npx eslint src/app.module.ts --debug
```

## 📞 **Getting Help**

### **When to Ask for Help**
- Error persists after trying all fixes above
- Error is not covered in this guide
- Error affects multiple team members
- Error is blocking deployment

### **Information to Provide**
- Full error message
- Steps to reproduce
- Environment details
- Recent changes made
- Output from troubleshooting scripts

### **Useful Commands for Debugging**
```bash
# System information
node --version
npm --version
git --version

# Project information
npm list --depth=0
cat package.json | jq '.scripts'

# Environment information
echo $NODE_ENV
echo $PATH
``` 