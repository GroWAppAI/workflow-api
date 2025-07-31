#!/bin/bash

# Phase 3: Documentation and Deployment Site Setup
# This script sets up comprehensive documentation structure

set -e

echo "📚 Starting Phase 3: Documentation and Deployment Site Setup"
echo "=========================================================="

echo "📦 Installing documentation dependencies..."

# Install documentation dependencies
npm install --save-dev \
  docusaurus \
  @docusaurus/core \
  @docusaurus/preset-classic \
  @docusaurus/theme-search-algolia \
  @docusaurus/plugin-content-docs \
  @docusaurus/plugin-content-blog \
  @docusaurus/plugin-content-pages \
  @docusaurus/plugin-google-analytics \
  @docusaurus/plugin-sitemap \
  swagger-ui-react \
  swagger-jsdoc \
  remark-gfm \
  rehype-highlight

echo "  ✅ Installed documentation dependencies"

echo "📁 Creating documentation structure..."

# Create documentation site structure
mkdir -p docs-site/{src,static,sidebars}
mkdir -p docs-site/src/{pages,components,css}
mkdir -p docs-site/src/pages/{api,cli,deployment,examples}

echo "  ✅ Created documentation site structure"

echo "⚙️  Configuring Docusaurus..."

# Create Docusaurus configuration
cat > docs-site/docusaurus.config.js << 'EOF'
const config = {
  title: 'GetApp Workflows',
  tagline: 'Enterprise Workflow Management API & CLI',
  url: 'https://docs.getapp.workflows.com',
  baseUrl: '/',
  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',
  favicon: 'img/favicon.ico',
  organizationName: 'getapp',
  projectName: 'workflows',

  presets: [
    [
      '@docusaurus/preset-classic',
      {
        docs: {
          sidebarPath: require.resolve('./sidebars.js'),
          editUrl: 'https://github.com/getapp/workflows/edit/main/docs/',
        },
        blog: {
          showReadingTime: true,
          editUrl: 'https://github.com/getapp/workflows/edit/main/blog/',
        },
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
      },
    ],
  ],

  themeConfig: {
    navbar: {
      title: 'GetApp Workflows',
      logo: {
        alt: 'GetApp Workflows Logo',
        src: 'img/logo.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'api',
          position: 'left',
          label: 'API',
        },
        {
          type: 'docSidebar',
          sidebarId: 'cli',
          position: 'left',
          label: 'CLI',
        },
        {
          type: 'docSidebar',
          sidebarId: 'deployment',
          position: 'left',
          label: 'Deployment',
        },
        {
          type: 'docSidebar',
          sidebarId: 'examples',
          position: 'left',
          label: 'Examples',
        },
        {
          href: 'https://github.com/getapp/workflows',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Docs',
          items: [
            {
              label: 'API Reference',
              to: '/docs/api/',
            },
            {
              label: 'CLI Guide',
              to: '/docs/cli/',
            },
            {
              label: 'Deployment',
              to: '/docs/deployment/',
            },
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/getapp/workflows',
            },
            {
              label: 'Discussions',
              href: 'https://github.com/getapp/workflows/discussions',
            },
            {
              label: 'Issues',
              href: 'https://github.com/getapp/workflows/issues',
            },
          ],
        },
        {
          title: 'More',
          items: [
            {
              label: 'Blog',
              to: '/blog',
            },
            {
              label: 'Changelog',
              to: '/docs/releases/changelog',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} GetApp Workflows. Built with Docusaurus.`,
    },
    colorMode: {
      defaultMode: 'light',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
    algolia: {
      appId: 'YOUR_ALGOLIA_APP_ID',
      apiKey: 'YOUR_ALGOLIA_API_KEY',
      indexName: 'getapp-workflows',
      contextualSearch: true,
    },
  },

  plugins: [
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'api',
        path: 'docs/api',
        routeBasePath: 'docs/api',
        sidebarPath: require.resolve('./sidebars/api.js'),
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'cli',
        path: 'docs/cli',
        routeBasePath: 'docs/cli',
        sidebarPath: require.resolve('./sidebars/cli.js'),
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'deployment',
        path: 'docs/deployment',
        routeBasePath: 'docs/deployment',
        sidebarPath: require.resolve('./sidebars/deployment.js'),
      },
    ],
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'examples',
        path: 'docs/examples',
        routeBasePath: 'docs/examples',
        sidebarPath: require.resolve('./sidebars/examples.js'),
      },
    ],
  ],
};

module.exports = config;
EOF

# Create sidebars configuration
cat > docs-site/sidebars.js << 'EOF'
const sidebars = {
  api: require('./sidebars/api.js'),
  cli: require('./sidebars/cli.js'),
  deployment: require('./sidebars/deployment.js'),
  examples: require('./sidebars/examples.js'),
};

module.exports = sidebars;
EOF

cat > docs-site/sidebars/api.js << 'EOF'
module.exports = {
  api: [
    {
      type: 'doc',
      id: 'introduction',
      label: 'Introduction',
    },
    {
      type: 'category',
      label: 'Authentication',
      items: [
        'authentication/overview',
        'authentication/jwt-tokens',
        'authentication/keycloak-sso',
        'authentication/error-codes',
      ],
    },
    {
      type: 'category',
      label: 'Endpoints',
      items: [
        'endpoints/workflows',
        'endpoints/policies',
        'endpoints/roles',
        'endpoints/device-types',
        'endpoints/monitoring',
      ],
    },
    {
      type: 'category',
      label: 'Error Handling',
      items: [
        'errors/overview',
        'errors/rate-limiting',
        'errors/validation',
      ],
    },
  ],
};
EOF

cat > docs-site/sidebars/cli.js << 'EOF'
module.exports = {
  cli: [
    {
      type: 'doc',
      id: 'introduction',
      label: 'Introduction',
    },
    {
      type: 'category',
      label: 'Installation',
      items: [
        'installation/overview',
        'installation/requirements',
        'installation/setup',
      ],
    },
    {
      type: 'category',
      label: 'Commands',
      items: [
        'commands/auth',
        'commands/workflows',
        'commands/policies',
        'commands/roles',
        'commands/health',
      ],
    },
    {
      type: 'category',
      label: 'Configuration',
      items: [
        'configuration/overview',
        'configuration/environment',
        'configuration/output-formats',
      ],
    },
    {
      type: 'category',
      label: 'Examples',
      items: [
        'examples/basic-usage',
        'examples/advanced-scenarios',
        'examples/troubleshooting',
      ],
    },
  ],
};
EOF

cat > docs-site/sidebars/deployment.js << 'EOF'
module.exports = {
  deployment: [
    {
      type: 'doc',
      id: 'introduction',
      label: 'Introduction',
    },
    {
      type: 'category',
      label: 'Requirements',
      items: [
        'requirements/system',
        'requirements/environment',
        'requirements/database',
      ],
    },
    {
      type: 'category',
      label: 'Installation',
      items: [
        'installation/docker',
        'installation/kubernetes',
        'installation/manual',
      ],
    },
    {
      type: 'category',
      label: 'Configuration',
      items: [
        'configuration/environment-variables',
        'configuration/database',
        'configuration/authentication',
      ],
    },
    {
      type: 'category',
      label: 'Troubleshooting',
      items: [
        'troubleshooting/common-issues',
        'troubleshooting/logs',
        'troubleshooting/debugging',
      ],
    },
  ],
};
EOF

cat > docs-site/sidebars/examples.js << 'EOF'
module.exports = {
  examples: [
    {
      type: 'doc',
      id: 'introduction',
      label: 'Introduction',
    },
    {
      type: 'category',
      label: 'Basic Workflows',
      items: [
        'basic/hello-world',
        'basic/data-processing',
        'basic/conditional-logic',
      ],
    },
    {
      type: 'category',
      label: 'Advanced Scenarios',
      items: [
        'advanced/policy-management',
        'advanced/role-assignment',
        'advanced/device-integration',
      ],
    },
    {
      type: 'category',
      label: 'Integrations',
      items: [
        'integrations/webhooks',
        'integrations/third-party',
        'integrations/custom-actions',
      ],
    },
  ],
};
EOF

echo "  ✅ Created Docusaurus configuration"

echo "📝 Creating documentation content..."

# Create API documentation
mkdir -p docs-site/docs/api/{authentication,endpoints,errors}
mkdir -p docs-site/docs/cli/{installation,commands,configuration,examples}
mkdir -p docs-site/docs/deployment/{requirements,installation,configuration,troubleshooting}
mkdir -p docs-site/docs/examples/{basic,advanced,integrations}

# API Documentation
cat > docs-site/docs/api/introduction.md << 'EOF'
# API Introduction

Welcome to the GetApp Workflows API documentation. This API provides comprehensive workflow management capabilities for enterprise applications.

## Quick Start

```bash
# Get an authentication token
curl -X POST https://api.getapp.workflows.com/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "your-username", "password": "your-password"}'

# Use the token to access protected endpoints
curl -X GET https://api.getapp.workflows.com/workflows \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Base URL

- **Production**: `https://api.getapp.workflows.com`
- **Staging**: `https://staging-api.getapp.workflows.com`
- **Development**: `http://localhost:3000`

## Authentication

All API requests require authentication. We support:

- **JWT Tokens**: Simple token-based authentication
- **Keycloak SSO**: Enterprise single sign-on integration

## Rate Limiting

- **Standard**: 1000 requests per hour
- **Enterprise**: 10000 requests per hour

## Response Format

All responses are returned in JSON format:

```json
{
  "success": true,
  "data": {
    // Response data
  },
  "message": "Operation completed successfully"
}
```

## Error Handling

Errors are returned with appropriate HTTP status codes and detailed error messages:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": {
      "field": "username",
      "issue": "Required field missing"
    }
  }
}
```
EOF

cat > docs-site/docs/api/authentication/overview.md << 'EOF'
# Authentication Overview

GetApp Workflows API supports multiple authentication methods to suit different use cases.

## Authentication Methods

### JWT Token Authentication

Simple token-based authentication suitable for most applications.

```bash
# Login to get a token
curl -X POST /auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "user", "password": "password"}'

# Use token in subsequent requests
curl -X GET /workflows \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Keycloak SSO Integration

Enterprise-grade single sign-on integration for organizations using Keycloak.

```bash
# Configure Keycloak settings
export KEYCLOAK_URL=https://keycloak.your-domain.com
export KEYCLOAK_REALM=your-realm
export KEYCLOAK_CLIENT_ID=your-client-id

# Authenticate via Keycloak
curl -X POST /auth/keycloak/login \
  -H "Content-Type: application/json" \
  -d '{"code": "AUTHORIZATION_CODE"}'
```

## Token Management

### Token Expiration

- **JWT Tokens**: 24 hours by default
- **Keycloak Tokens**: Based on Keycloak configuration

### Token Refresh

```bash
# Refresh an expiring token
curl -X POST /auth/refresh \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Token Validation

```bash
# Validate a token
curl -X GET /auth/validate \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Security Best Practices

1. **Store tokens securely**: Never expose tokens in client-side code
2. **Use HTTPS**: Always use HTTPS in production
3. **Rotate tokens regularly**: Implement token rotation for long-lived applications
4. **Monitor usage**: Track authentication attempts and failures
5. **Implement rate limiting**: Prevent brute force attacks

## Error Codes

| Code | Description | Solution |
|------|-------------|----------|
| `AUTH_INVALID_CREDENTIALS` | Invalid username or password | Check credentials |
| `AUTH_TOKEN_EXPIRED` | Token has expired | Refresh token |
| `AUTH_TOKEN_INVALID` | Token is malformed | Re-authenticate |
| `AUTH_INSUFFICIENT_PERMISSIONS` | User lacks required permissions | Contact administrator |
EOF

# CLI Documentation
cat > docs-site/docs/cli/introduction.md << 'EOF'
# CLI Introduction

The GetApp Workflows CLI provides a powerful command-line interface for managing workflows, policies, and system configuration.

## Installation

### Global Installation

```bash
npm install -g getapp-workflows-cli
```

### Local Installation

```bash
npm install getapp-workflows-cli
npx getapp-workflows-cli --help
```

## Quick Start

```bash
# Configure the CLI
nest-cli config setup

# Login to your account
nest-cli auth login

# List your workflows
nest-cli workflow list

# Create a new workflow
nest-cli workflow create --name "My Workflow" --description "A test workflow"
```

## Command Structure

All CLI commands follow this pattern:

```bash
nest-cli <command> <subcommand> [options] [arguments]
```

### Examples

```bash
# Authentication
nest-cli auth login [username] [password]
nest-cli auth logout
nest-cli auth token show

# Workflow management
nest-cli workflow list
nest-cli workflow create --name "Workflow Name"
nest-cli workflow execute <workflow-id>

# Policy management
nest-cli policy list
nest-cli policy create --name "Policy Name"
nest-cli policy assign --policy-id <id> --role-id <role-id>

# System health
nest-cli health
nest-cli health detailed
```

## Output Formats

The CLI supports multiple output formats:

### JSON Output

```bash
nest-cli workflow list --format json
```

```json
{
  "workflows": [
    {
      "id": "wf-123",
      "name": "Test Workflow",
      "status": "active",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ]
}
```

### Table Output (Default)

```bash
nest-cli workflow list --format table
```

```
┌─────────┬────────────────┬─────────┬─────────────────────┐
│ ID      │ Name           │ Status  │ Created At          │
├─────────┼────────────────┼─────────┼─────────────────────┤
│ wf-123  │ Test Workflow  │ active  │ 2024-01-15 10:30:00 │
└─────────┴────────────────┴─────────┴─────────────────────┘
```

### CSV Output

```bash
nest-cli workflow list --format csv
```

```csv
ID,Name,Status,Created At
wf-123,Test Workflow,active,2024-01-15T10:30:00Z
```

## Configuration

### Environment Variables

```bash
export NEST_CLI_BASE_URL=http://localhost:3000
export NEST_CLI_KEYCLOAK_URL=https://keycloak.getapp.sh
export NEST_CLI_OUTPUT_FORMAT=json
```

### Configuration File

The CLI stores configuration in `~/.nest-cli/config.json`:

```json
{
  "baseUrl": "http://localhost:3000",
  "keycloakUrl": "https://keycloak.getapp.sh",
  "outputFormat": "table",
  "timeout": 30000
}
```

## Interactive Mode

For complex operations, the CLI provides interactive prompts:

```bash
nest-cli workflow create
# CLI will prompt for:
# - Workflow name
# - Description
# - Steps configuration
# - Confirmation
```
EOF

# Deployment Documentation
cat > docs-site/docs/deployment/introduction.md << 'EOF'
# Deployment Guide

This guide covers deploying GetApp Workflows in various environments.

## Deployment Options

### Docker Deployment (Recommended)

Quick and consistent deployment using Docker containers.

### Kubernetes Deployment

Enterprise-grade orchestration for production environments.

### Manual Installation

Step-by-step installation for custom environments.

## Prerequisites

### System Requirements

- **Node.js**: 16.x or higher
- **Database**: PostgreSQL 12+ or MySQL 8+
- **Memory**: 2GB RAM minimum, 4GB recommended
- **Storage**: 10GB available space
- **Network**: HTTPS access for production

### Environment Requirements

- **Development**: Local development environment
- **Staging**: Isolated testing environment
- **Production**: High-availability setup

## Quick Deployment

### Docker Compose (Development)

```bash
# Clone the repository
git clone https://github.com/getapp/workflows.git
cd workflows

# Create environment file
cp .env.example .env
# Edit .env with your configuration

# Start services
docker-compose up -d

# Verify deployment
curl http://localhost:3000/health
```

### Kubernetes (Production)

```bash
# Apply namespace
kubectl apply -f k8s/namespace.yaml

# Apply secrets
kubectl apply -f k8s/secrets.yaml

# Deploy application
kubectl apply -f k8s/deployment.yaml

# Apply service
kubectl apply -f k8s/service.yaml

# Apply ingress
kubectl apply -f k8s/ingress.yaml
```

## Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `NODE_ENV` | Environment mode | `development` | No |
| `PORT` | Server port | `3000` | No |
| `DATABASE_URL` | Database connection string | - | Yes |
| `JWT_SECRET` | JWT signing secret | - | Yes |
| `KEYCLOAK_URL` | Keycloak server URL | - | No |
| `KEYCLOAK_REALM` | Keycloak realm | - | No |
| `KEYCLOAK_CLIENT_ID` | Keycloak client ID | - | No |

### Database Configuration

#### PostgreSQL

```bash
# Install PostgreSQL
sudo apt-get install postgresql postgresql-contrib

# Create database
sudo -u postgres createdb getapp_workflows

# Create user
sudo -u postgres createuser getapp_user

# Grant privileges
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE getapp_workflows TO getapp_user;"
```

#### MySQL

```bash
# Install MySQL
sudo apt-get install mysql-server

# Create database
mysql -u root -p -e "CREATE DATABASE getapp_workflows;"

# Create user
mysql -u root -p -e "CREATE USER 'getapp_user'@'localhost' IDENTIFIED BY 'password';"

# Grant privileges
mysql -u root -p -e "GRANT ALL PRIVILEGES ON getapp_workflows.* TO 'getapp_user'@'localhost';"
```

## Monitoring

### Health Checks

```bash
# Basic health check
curl http://localhost:3000/health

# Detailed health check
curl http://localhost:3000/health/detailed
```

### Logs

```bash
# View application logs
docker logs getapp-workflows-api

# View database logs
docker logs getapp-workflows-db
```

### Metrics

The application exposes metrics at `/metrics` endpoint:

```bash
curl http://localhost:3000/metrics
```

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check database service is running
   - Verify connection string
   - Check firewall settings

2. **Authentication Issues**
   - Verify JWT secret is set
   - Check Keycloak configuration
   - Validate token expiration

3. **Performance Issues**
   - Monitor database performance
   - Check memory usage
   - Review query optimization

### Support

- **Documentation**: [docs.getapp.workflows.com](https://docs.getapp.workflows.com)
- **GitHub Issues**: [github.com/getapp/workflows/issues](https://github.com/getapp/workflows/issues)
- **Community**: [github.com/getapp/workflows/discussions](https://github.com/getapp/workflows/discussions)
EOF

# Examples Documentation
cat > docs-site/docs/examples/introduction.md << 'EOF'
# Examples

This section provides practical examples of using GetApp Workflows for common scenarios.

## Getting Started

### Hello World Workflow

Create a simple workflow that prints "Hello, World!":

```bash
# Using CLI
nest-cli workflow create --name "Hello World" --template basic

# Using API
curl -X POST /workflows \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Hello World",
    "description": "A simple hello world workflow",
    "steps": [
      {
        "name": "Print Hello",
        "type": "action",
        "config": {
          "action": "print",
          "message": "Hello, World!"
        }
      }
    ]
  }'
```

### Data Processing Workflow

Process data with multiple steps:

```bash
# Create workflow with data processing
nest-cli workflow create --name "Data Processor" \
  --step "input:data" \
  --step "transform:uppercase" \
  --step "output:file"
```

## Common Patterns

### Conditional Logic

```javascript
// Workflow with conditional steps
{
  "name": "Conditional Workflow",
  "steps": [
    {
      "name": "Check Condition",
      "type": "condition",
      "config": {
        "condition": "data.value > 10",
        "trueStep": "Process High Value",
        "falseStep": "Process Low Value"
      }
    },
    {
      "name": "Process High Value",
      "type": "action",
      "config": {
        "action": "process",
        "method": "high_value_processing"
      }
    },
    {
      "name": "Process Low Value",
      "type": "action",
      "config": {
        "action": "process",
        "method": "low_value_processing"
      }
    }
  ]
}
```

### Error Handling

```javascript
// Workflow with error handling
{
  "name": "Error Handling Workflow",
  "steps": [
    {
      "name": "Main Process",
      "type": "action",
      "config": {
        "action": "process_data"
      },
      "errorHandling": {
        "onError": "Handle Error",
        "retry": {
          "maxAttempts": 3,
          "delay": 1000
        }
      }
    },
    {
      "name": "Handle Error",
      "type": "action",
      "config": {
        "action": "log_error",
        "level": "error"
      }
    }
  ]
}
```

## Advanced Scenarios

### Policy Management

```bash
# Create a policy
nest-cli policy create --name "Data Access Policy" \
  --description "Policy for data access control" \
  --rules '{"data_access": {"allowed": ["read", "write"]}}'

# Assign policy to role
nest-cli policy assign --policy-id "pol-123" --role-id "role-456"

# Apply policy to workflow
nest-cli workflow apply-policy --workflow-id "wf-123" --policy-id "pol-123"
```

### Role Assignment

```bash
# Create a role
nest-cli role create --name "Workflow Manager" \
  --description "Role for managing workflows" \
  --permissions "workflow:create,workflow:read,workflow:update"

# Assign role to user
nest-cli role assign --role-id "role-123" --user-id "user-456"

# Check user permissions
nest-cli role permissions --user-id "user-456"
```

### Device Integration

```bash
# Register a device type
nest-cli device-type create --name "IoT Sensor" \
  --description "IoT sensor device type" \
  --capabilities "temperature,humidity,pressure"

# Create device instance
nest-cli device create --type-id "dt-123" \
  --name "Sensor-001" \
  --location "Building A, Floor 1"

# Monitor device data
nest-cli monitoring device-data --device-id "dev-123" \
  --timeframe "last-24-hours"
```

## Integration Examples

### Webhook Integration

```javascript
// Configure webhook
{
  "name": "Webhook Integration",
  "steps": [
    {
      "name": "Receive Webhook",
      "type": "webhook",
      "config": {
        "endpoint": "/webhook/data",
        "method": "POST",
        "headers": {
          "Content-Type": "application/json"
        }
      }
    },
    {
      "name": "Process Data",
      "type": "action",
      "config": {
        "action": "process_webhook_data"
      }
    },
    {
      "name": "Send Response",
      "type": "response",
      "config": {
        "statusCode": 200,
        "body": {
          "success": true,
          "message": "Data processed successfully"
        }
      }
    }
  ]
}
```

### Third-Party API Integration

```javascript
// External API integration
{
  "name": "External API Workflow",
  "steps": [
    {
      "name": "Fetch Data",
      "type": "http",
      "config": {
        "url": "https://api.external-service.com/data",
        "method": "GET",
        "headers": {
          "Authorization": "Bearer EXTERNAL_API_TOKEN"
        }
      }
    },
    {
      "name": "Transform Data",
      "type": "action",
      "config": {
        "action": "transform_external_data"
      }
    },
    {
      "name": "Store Results",
      "type": "action",
      "config": {
        "action": "store_processed_data"
      }
    }
  ]
}
```

## Best Practices

### Workflow Design

1. **Keep workflows simple**: Break complex workflows into smaller, manageable pieces
2. **Use meaningful names**: Choose descriptive names for workflows and steps
3. **Add documentation**: Include descriptions for workflows and complex steps
4. **Handle errors**: Always include error handling in production workflows
5. **Test thoroughly**: Test workflows in development before deploying to production

### Performance Optimization

1. **Use async operations**: Leverage async/await for better performance
2. **Implement caching**: Cache frequently accessed data
3. **Optimize database queries**: Use efficient queries and indexing
4. **Monitor resource usage**: Track memory and CPU usage
5. **Scale horizontally**: Use load balancing for high-traffic applications

### Security Considerations

1. **Validate inputs**: Always validate and sanitize input data
2. **Use secure authentication**: Implement proper authentication and authorization
3. **Encrypt sensitive data**: Encrypt data at rest and in transit
4. **Implement rate limiting**: Prevent abuse and ensure fair usage
5. **Regular security updates**: Keep dependencies and systems updated
EOF

echo "  ✅ Created documentation content"

echo "📋 Creating release notes template..."

# Create release notes structure
mkdir -p docs-site/docs/releases
cat > docs-site/docs/releases/changelog.md << 'EOF'
# Changelog

All notable changes to GetApp Workflows will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- New features that were added

### Changed
- Changes in existing functionality

### Deprecated
- Features that will be removed in upcoming releases

### Removed
- Features that were removed

### Fixed
- Bug fixes

### Security
- Security vulnerability fixes

## [1.0.0] - 2024-01-15

### Added
- Initial release of GetApp Workflows
- Complete API with 142+ endpoints
- CLI tool with interactive commands
- Authentication with JWT and Keycloak SSO
- Workflow management system
- Policy and role management
- Device type management
- Monitoring and health checks
- Comprehensive documentation
- Docker and Kubernetes deployment support

### Security
- JWT token authentication
- Keycloak SSO integration
- Role-based access control
- Input validation and sanitization
- Rate limiting and abuse prevention

## [0.9.0] - 2024-01-01

### Added
- Beta release for testing
- Core workflow functionality
- Basic authentication
- CLI tool foundation

### Changed
- Improved performance
- Enhanced error handling
- Better documentation

## [0.8.0] - 2023-12-15

### Added
- Alpha release
- Basic API endpoints
- Simple CLI interface
- Initial documentation

### Fixed
- Various bug fixes and improvements
EOF

cat > docs-site/docs/releases/migration-guide.md << 'EOF'
# Migration Guide

This guide helps you migrate between different versions of GetApp Workflows.

## Migration from 0.9.0 to 1.0.0

### Breaking Changes

#### API Changes

1. **Authentication Endpoints**
   - `/auth/login` now requires `username` instead of `email`
   - JWT tokens now expire after 24 hours (was 7 days)

2. **Workflow Endpoints**
   - `/workflows` POST now requires `steps` array
   - Workflow execution now returns execution ID

3. **Database Schema**
   - New `workflow_instances` table
   - Updated `workflow_templates` schema

#### CLI Changes

1. **Command Structure**
   - `nest-cli workflow` now requires subcommands
   - `nest-cli config` replaces `nest-cli setup`

2. **Configuration**
   - Configuration file moved to `~/.nest-cli/config.json`
   - New environment variables for Keycloak integration

### Migration Steps

#### 1. Backup Your Data

```bash
# Export current data
nest-cli export --format json --output backup.json
```

#### 2. Update Configuration

```bash
# Update CLI configuration
nest-cli config migrate

# Update environment variables
export NEST_CLI_KEYCLOAK_URL=https://keycloak.getapp.sh
export NEST_CLI_KEYCLOAK_REALM=getapp
export NEST_CLI_KEYCLOAK_CLIENT_ID=api
```

#### 3. Update Database Schema

```bash
# Run database migrations
npm run db:migrate

# Verify migration
npm run db:verify
```

#### 4. Update API Calls

```javascript
// Old authentication
const response = await fetch('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'user@example.com', password: 'password' })
});

// New authentication
const response = await fetch('/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'user', password: 'password' })
});
```

#### 5. Update CLI Usage

```bash
# Old workflow creation
nest-cli create-workflow --name "My Workflow"

# New workflow creation
nest-cli workflow create --name "My Workflow" --description "Description"
```

### Rollback Plan

If migration fails, you can rollback:

```bash
# Restore from backup
nest-cli import --file backup.json

# Revert database
npm run db:rollback

# Restore old configuration
cp ~/.nest-cli/config.json.backup ~/.nest-cli/config.json
```

## Migration from 0.8.0 to 0.9.0

### Breaking Changes

1. **API Versioning**
   - All endpoints now require API version header
   - Default version is `v1`

2. **Authentication**
   - JWT tokens now include user roles
   - Token refresh endpoint changed

### Migration Steps

#### 1. Update API Headers

```javascript
// Add API version header to all requests
const headers = {
  'Authorization': `Bearer ${token}`,
  'X-API-Version': 'v1'
};
```

#### 2. Update Authentication

```javascript
// Handle new token format with roles
const token = jwt.decode(response.token);
const userRoles = token.roles || [];
```

## Testing Migration

### Pre-Migration Testing

```bash
# Run migration tests
npm run test:migration

# Verify compatibility
npm run test:compatibility
```

### Post-Migration Testing

```bash
# Test all functionality
npm run test:all

# Test specific features
npm run test:api
npm run test:cli
```

## Support

If you encounter issues during migration:

1. **Check the logs**: Review application and database logs
2. **Verify configuration**: Ensure all settings are correct
3. **Test incrementally**: Test one component at a time
4. **Contact support**: Reach out to our support team

### Getting Help

- **Documentation**: [docs.getapp.workflows.com](https://docs.getapp.workflows.com)
- **GitHub Issues**: [github.com/getapp/workflows/issues](https://github.com/getapp/workflows/issues)
- **Community**: [github.com/getapp/workflows/discussions](https://github.com/getapp/workflows/discussions)
EOF

echo "  ✅ Created release notes and migration guides"

echo "📋 Creating documentation scripts..."

# Create documentation scripts
cat > scripts/documentation/build-docs.sh << 'EOF'
#!/bin/bash

echo "📚 Building Documentation Site..."

# Navigate to docs site directory
cd docs-site

# Install dependencies if not already installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing documentation dependencies..."
    npm install
fi

# Build the documentation site
echo "🔨 Building site..."
npm run build

# Copy built site to docs directory
echo "📁 Copying built site..."
cp -r build/* ../docs/

echo "✅ Documentation built successfully!"
echo "📖 Site available at: docs/index.html"
EOF

cat > scripts/documentation/serve-docs.sh << 'EOF'
#!/bin/bash

echo "🌐 Starting Documentation Server..."

# Navigate to docs site directory
cd docs-site

# Install dependencies if not already installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing documentation dependencies..."
    npm install
fi

# Start the development server
echo "🚀 Starting development server..."
npm run serve
EOF

cat > scripts/documentation/update-api-docs.sh << 'EOF'
#!/bin/bash

echo "📝 Updating API Documentation..."

# Generate OpenAPI specification
echo "🔧 Generating OpenAPI spec..."
npm run build:api-docs

# Update documentation
echo "📄 Updating documentation files..."
node scripts/generate-api-docs.js

echo "✅ API documentation updated!"
EOF

chmod +x scripts/documentation/*.sh

echo "  ✅ Created documentation scripts"

echo "📊 Updating package.json with documentation scripts..."

# Add documentation scripts to package.json
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

pkg.scripts = {
  ...pkg.scripts,
  'docs:build': './scripts/documentation/build-docs.sh',
  'docs:serve': './scripts/documentation/serve-docs.sh',
  'docs:update-api': './scripts/documentation/update-api-docs.sh',
  'docs:deploy': 'npm run docs:build && npm run docs:serve'
};

fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
"

echo "  ✅ Updated package.json"

echo "📊 Phase 3 Summary:"
echo "  📦 Installed documentation dependencies"
echo "  📁 Created documentation structure"
echo "  ⚙️  Configured Docusaurus"
echo "  📝 Created documentation content"
echo "  📋 Created release notes"
echo "  📋 Created documentation scripts"
echo "  📊 Updated package.json"

echo ""
echo "✅ Phase 3 Complete!"
echo ""
echo "To build and serve documentation:"
echo "  npm run docs:build    # Build documentation site"
echo "  npm run docs:serve    # Serve documentation locally"
echo "  npm run docs:update-api # Update API documentation"
echo ""
echo "Documentation site will be available at:"
echo "  http://localhost:3000 (when served)"
echo "  docs/index.html (when built)" 