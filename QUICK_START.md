# GetApp Workflows - Quick Start Guide

This guide will help you quickly deploy the GetApp Workflows NestJS API and CLI tool with comprehensive testing and documentation.

## 🚀 Quick Deployment

### Prerequisites

- **Node.js**: 16.x or higher
- **NPM**: 8.x or higher
- **Git**: For version control
- **Docker**: Optional, for containerized deployment

### One-Command Deployment

Run the complete deployment process with a single command:

```bash
# Make the master script executable
chmod +x scripts/deploy-all-phases.sh

# Run the complete deployment
./scripts/deploy-all-phases.sh
```

This will execute all three phases:
1. **Phase 1**: Code cleanup and organization
2. **Phase 2**: Comprehensive testing suite setup
3. **Phase 3**: Documentation and deployment site setup

## 📋 Manual Step-by-Step Process

If you prefer to run phases individually:

### Phase 1: Code Cleanup

```bash
# Run Phase 1 cleanup
chmod +x scripts/phase1-cleanup.sh
./scripts/phase1-cleanup.sh
```

**What this does:**
- Removes unnecessary files and documentation
- Organizes code structure
- Updates package.json with proper metadata
- Creates clean directory structure

### Phase 2: Testing Setup

```bash
# Run Phase 2 testing setup
chmod +x scripts/phase2-testing-setup.sh
./scripts/phase2-testing-setup.sh
```

**What this does:**
- Installs testing dependencies (Jest, K6, Playwright)
- Creates comprehensive test structure
- Sets up unit, integration, E2E, and performance tests
- Configures test scripts and coverage reporting

### Phase 3: Documentation Setup

```bash
# Run Phase 3 documentation setup
chmod +x scripts/phase3-documentation-setup.sh
./scripts/phase3-documentation-setup.sh
```

**What this does:**
- Installs Docusaurus documentation framework
- Creates comprehensive documentation structure
- Sets up API, CLI, deployment, and example guides
- Configures documentation build and serve scripts

## 🧪 Testing Your Deployment

After deployment, verify everything works:

```bash
# Run all tests
npm run test:all

# Run specific test types
npm run test:unit        # Unit tests
npm run test:integration # Integration tests
npm run test:e2e         # E2E tests
npm run test:performance # Performance tests

# Check test coverage
npm run test:coverage
```

## 📚 Documentation

Build and serve the documentation:

```bash
# Build documentation site
npm run docs:build

# Serve documentation locally
npm run docs:serve

# Update API documentation
npm run docs:update-api
```

The documentation will be available at:
- **Local**: http://localhost:3000
- **Built**: `docs/index.html`

## 🚀 Production Deployment

### Docker Deployment

```bash
# Build Docker image
docker build -t getapp-workflows .

# Run container
docker run -p 3000:3000 getapp-workflows
```

### Kubernetes Deployment

```bash
# Apply Kubernetes manifests
kubectl apply -f k8s/

# Check deployment status
kubectl get pods -n getapp-workflows
```

## 📊 Project Structure After Deployment

```
getapp-workflows/
├── src/                    # Source code
│   ├── auth/              # Authentication
│   ├── commands/          # CLI commands
│   ├── workflow/          # Workflow management
│   └── ...
├── test/                  # Test files
│   ├── unit/             # Unit tests
│   ├── integration/      # Integration tests
│   ├── e2e/             # E2E tests
│   └── performance/     # Performance tests
├── docs-site/            # Documentation site
├── docs/                 # Built documentation
├── scripts/              # Deployment scripts
├── coverage/             # Test coverage reports
└── dist/                 # Built application
```

## 🔧 Available Commands

### Testing Commands
```bash
npm run test:unit        # Unit tests
npm run test:integration # Integration tests
npm run test:e2e         # E2E tests
npm run test:performance # Performance tests
npm run test:all         # All tests
npm run test:coverage    # Coverage report
npm run test:watch       # Watch mode
```

### Documentation Commands
```bash
npm run docs:build       # Build documentation
npm run docs:serve       # Serve documentation
npm run docs:update-api  # Update API docs
```

### Development Commands
```bash
npm run build           # Build application
npm run start           # Start production server
npm run start:dev       # Start development server
npm run lint            # Lint code
npm run lint:fix        # Fix linting issues
```

## 🐛 Troubleshooting

### Common Issues

1. **Node.js Version Error**
   ```bash
   # Check Node.js version
   node --version
   
   # Install Node.js 16+ if needed
   # Use nvm or download from nodejs.org
   ```

2. **Permission Denied**
   ```bash
   # Make scripts executable
   chmod +x scripts/*.sh
   ```

3. **Test Failures**
   ```bash
   # Check test logs
   npm run test:unit -- --verbose
   
   # Run specific failing test
   npm run test:unit -- --testNamePattern="AuthController"
   ```

4. **Documentation Build Issues**
   ```bash
   # Clear cache and rebuild
   rm -rf docs-site/node_modules
   npm install
   npm run docs:build
   ```

### Getting Help

- **Documentation**: Check the built docs at `docs/index.html`
- **Issues**: Create an issue on GitHub
- **Discussions**: Join community discussions
- **Logs**: Check application and test logs for detailed error messages

## 📈 Next Steps

After successful deployment:

1. **Review the codebase** - Ensure all cleanup was successful
2. **Run all tests** - Verify everything works correctly
3. **Build documentation** - Create the documentation site
4. **Deploy to staging** - Test in a staging environment
5. **Deploy to production** - Deploy to your production environment
6. **Monitor and maintain** - Set up monitoring and maintenance procedures

## 🎯 Success Criteria

Your deployment is successful when:

- ✅ All tests pass (`npm run test:all`)
- ✅ Documentation builds without errors (`npm run docs:build`)
- ✅ Application starts successfully (`npm run start`)
- ✅ CLI tool works (`nest-cli --help`)
- ✅ Code coverage is >90% (`npm run test:coverage`)

## 📞 Support

If you need help with deployment:

- **Documentation**: [docs.getapp.workflows.com](https://docs.getapp.workflows.com)
- **GitHub Issues**: [github.com/getapp/workflows/issues](https://github.com/getapp/workflows/issues)
- **Community**: [github.com/getapp/workflows/discussions](https://github.com/getapp/workflows/discussions)

---

**Happy Deploying! 🚀** 