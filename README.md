# GetApp Workflows API

[![CI/CD Pipeline](https://github.com/GroWAppAI/workflow-api/workflows/GetApp%20Workflows%20CI%2FCD/badge.svg)](https://github.com/GroWAppAI/workflow-api/actions)
[![Docker Image](https://img.shields.io/badge/docker-ghcr.io%2Fgrowappai%2Fworkflow--api-blue)](https://github.com/orgs/GroWAppAI/packages/container/package/workflow-api)
[![TypeScript](https://img.shields.io/badge/typescript-5.2.2-blue.svg)](https://www.typescriptlang.org/)
[![NestJS](https://img.shields.io/badge/nestjs-10.0.0-red.svg)](https://nestjs.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 🚀 Enterprise Workflow Management API & CLI

A comprehensive, production-ready workflow management system built with NestJS, featuring policy-driven automation, multi-platform Docker support, and enterprise-grade security.

### ✨ Key Features

- **🔐 Enterprise Authentication** - Keycloak SSO integration with JWT tokens
- **📋 Policy-Driven Workflows** - Role-based access control and approval workflows
- **🔗 n8n Integration** - Seamless workflow automation with n8n
- **🐳 Multi-Platform Docker** - AMD64 & ARM64 support with health checks
- **🛡️ Security First** - Comprehensive security scanning and audit logs
- **📊 Real-time Monitoring** - Built-in health checks and performance metrics
- **🔄 CI/CD Ready** - Complete GitHub Actions pipeline with automated testing

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   API Gateway   │    │   n8n Engine    │
│   (React/Vue)   │◄──►│   (NestJS)      │◄──►│   (Automation)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   PostgreSQL    │    │   Redis Cache   │    │   Audit Logs    │
│   (Database)    │    │   (Session)     │    │   (Security)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- Docker & Docker Compose
- PostgreSQL 15+
- n8n instance

### Local Development

```bash
# Clone the repository
git clone https://github.com/GroWAppAI/workflow-api.git
cd workflow-api

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run the application
npm run start:dev

# Access the API
curl http://localhost:3000/health
```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build manually
docker build -t workflow-api .
docker run -p 3000:3000 workflow-api
```

## 📚 API Documentation

### Health Check
```bash
GET /health
# Returns application health status
```

### Authentication
```bash
GET /api/auth/keycloak/login
# Initiate Keycloak SSO login

GET /api/auth/keycloak/callback
# Handle OAuth callback
```

### Workflow Management
```bash
POST /api/workflow/create
# Create new workflow

GET /api/workflow/list
# List all workflows

POST /api/workflow/run
# Execute workflow
```

### Policy Management
```bash
POST /api/policy/create
# Create approval policy

GET /api/policy/list
# List policies

POST /api/policy/approve
# Approve workflow
```

## 🔧 Configuration

### Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/workflows
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=password
POSTGRES_DB=workflows

# Authentication
JWT_SECRET=your-jwt-secret
SESSION_SECRET=your-session-secret

# n8n Integration
N8N_URL=https://n8n.your-domain.com
N8N_API_KEY=your-n8n-api-key

# Security
NODE_ENV=production
LOG_LEVEL=info
```

## 🧪 Testing

```bash
# Run all tests
npm run test:all

# Unit tests only
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# With coverage
npm run test:coverage
```

## 🐳 Docker Images

### Available Images

- **Latest:** `ghcr.io/growappai/workflow-api:latest`
- **Main Branch:** `ghcr.io/growappai/workflow-api:main`
- **Version Tags:** `ghcr.io/growappai/workflow-api:v1.0.0`

### Multi-Platform Support

- **AMD64** (x86_64) - Intel/AMD processors
- **ARM64** (aarch64) - Apple Silicon, ARM servers

### Pull and Run

```bash
# Pull the latest image
docker pull ghcr.io/growappai/workflow-api:latest

# Run with environment variables
docker run -d \
  -p 3000:3000 \
  -e DATABASE_URL=postgresql://user:pass@host:5432/db \
  -e JWT_SECRET=your-secret \
  ghcr.io/growappai/workflow-api:latest
```

## 🔒 Security Features

### Built-in Security

- **🔐 JWT Authentication** - Secure token-based auth
- **🛡️ SSO Integration** - Keycloak enterprise authentication
- **📝 Audit Logging** - Complete activity tracking
- **🔍 Security Scanning** - Automated vulnerability detection
- **🔄 Rate Limiting** - API protection against abuse
- **🔒 CORS Protection** - Cross-origin request security

### Security Scanning

```bash
# Run security audit
npm audit

# Run Snyk security scan
npx snyk test

# Check for vulnerabilities
npm audit --audit-level moderate
```

## 📊 Monitoring & Health

### Health Endpoints

```bash
# Application health
GET /health

# Database health
GET /api/health/db

# n8n connectivity
GET /api/health/n8n

# System metrics
GET /api/health/metrics
```

### Metrics & Logging

- **Structured Logging** - JSON format with correlation IDs
- **Performance Metrics** - Response times, throughput
- **Error Tracking** - Comprehensive error reporting
- **Health Checks** - Automated system monitoring

## 🚀 CI/CD Pipeline

### Automated Workflows

Our GitHub Actions pipeline includes:

1. **🔍 Code Quality** - TypeScript, ESLint, security scans
2. **🧪 Testing** - Unit, integration, and E2E tests
3. **🏗️ Building** - Multi-platform Docker images
4. **🔒 Security** - Automated vulnerability scanning
5. **📦 Deployment** - Container registry publishing

### Pipeline Status

[![CI/CD Pipeline](https://github.com/GroWAppAI/workflow-api/workflows/GetApp%20Workflows%20CI%2FCD/badge.svg)](https://github.com/GroWAppAI/workflow-api/actions)

## 🛠️ Development

### Project Structure

```
src/
├── auth/                 # Authentication & authorization
├── workflow/            # Core workflow management
├── common/              # Shared utilities
├── config/              # Configuration management
└── main.ts             # Application entry point

test/
├── unit/               # Unit tests
├── integration/        # Integration tests
└── e2e/               # End-to-end tests

.github/
└── workflows/         # CI/CD pipeline definitions
```

### Available Scripts

```bash
# Development
npm run start:dev      # Start development server
npm run start:debug    # Start with debugging
npm run build          # Build application
npm run build:cli      # Build CLI tool

# Testing
npm run test:unit      # Unit tests
npm run test:integration # Integration tests
npm run test:e2e       # E2E tests
npm run test:coverage  # Coverage report

# Code Quality
npm run lint           # ESLint check
npm run lint:fix       # Auto-fix linting issues
npm run type-check     # TypeScript compilation check

# Database
npm run db:migrate     # Run migrations
npm run db:seed        # Seed database
```

## 🤝 Contributing

### Development Setup

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/amazing-feature
   ```
3. **Make your changes**
4. **Run tests**
   ```bash
   npm run test:all
   ```
5. **Commit your changes**
   ```bash
   git commit -m 'feat: add amazing feature'
   ```
6. **Push to the branch**
   ```bash
   git push origin feature/amazing-feature
   ```
7. **Open a Pull Request**

### Code Standards

- **TypeScript** - Strict type checking enabled
- **ESLint** - Code quality and consistency
- **Prettier** - Code formatting
- **Jest** - Comprehensive testing
- **Conventional Commits** - Standardized commit messages

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Getting Help

- **📖 Documentation** - [API Docs](https://github.com/GroWAppAI/workflow-api/docs)
- **🐛 Issues** - [GitHub Issues](https://github.com/GroWAppAI/workflow-api/issues)
- **💬 Discussions** - [GitHub Discussions](https://github.com/GroWAppAI/workflow-api/discussions)
- **📧 Email** - support@growapp.ai

### Community

- **🌟 Star the repository** if you find it useful
- **🔗 Share** with your network
- **💡 Suggest features** via GitHub Issues
- **🐛 Report bugs** with detailed information

## 🙏 Acknowledgments

- **NestJS** - Amazing framework for building scalable applications
- **n8n** - Powerful workflow automation platform
- **PostgreSQL** - Reliable database for enterprise applications
- **Docker** - Containerization for consistent deployments
- **GitHub Actions** - Automated CI/CD pipeline

---

**Built with ❤️ by the GroWAppAI Team**

[![GroWAppAI](https://img.shields.io/badge/GroWAppAI-Enterprise%20AI%20Solutions-blue)](https://growapp.ai) 