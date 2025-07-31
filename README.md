# NestJS API CLI Tool

A comprehensive command-line interface for interacting with NestJS API endpoints, providing a user-friendly way to manage workflows, projects, policies, roles, and more.

## 🚀 Features

- **Complete API Coverage** - Support for all 142+ NestJS API endpoints
- **Authentication Management** - JWT token and Keycloak SSO integration
- **Multiple Output Formats** - JSON, table, and CSV output
- **Interactive Commands** - User-friendly prompts and confirmations
- **Configuration Management** - Persistent settings and environment setup
- **Error Handling** - Comprehensive error messages and recovery
- **Colorized Output** - Beautiful terminal output with colors and icons

## 📦 Installation

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Install from source
```bash
# Clone the repository
git clone <repository-url>
cd nestjs-api-cli

# Install dependencies
npm install

# Build the project
npm run build

# Link globally (optional)
npm link
```

### Install globally
```bash
npm install -g nestjs-api-cli
```

## ⚙️ Configuration

### Quick Setup
```bash
# Interactive setup
nest-cli config setup

# Or set individual values
nest-cli config set base-url http://localhost:3000
nest-cli config set keycloak-url https://keycloak.getapp.sh
nest-cli config set output-format json
```

### Environment Variables
```bash
export NEST_CLI_BASE_URL=http://localhost:3000
export NEST_CLI_KEYCLOAK_URL=https://keycloak.getapp.sh
export NEST_CLI_KEYCLOAK_REALM=getapp
export NEST_CLI_KEYCLOAK_CLIENT_ID=api
```

## 🔐 Authentication

### Login
```bash
# Interactive login
nest-cli auth login

# Direct login
nest-cli auth login admin password123

# With token
nest-cli --token your-jwt-token project list
```

### Token Management
```bash
# Show current token
nest-cli auth token show

# Validate token
nest-cli auth token validate

# Logout
nest-cli auth logout
```

## 📋 Available Commands

### Authentication
```bash
nest-cli auth login [username] [password]  # Login with credentials
nest-cli auth logout                       # Logout and clear token
nest-cli auth token [show|validate]        # Token management
```

### Health & Status
```bash
nest-cli health                            # Basic health check
nest-cli health status                     # Detailed system status
nest-cli health check                      # Comprehensive health check
```

### Configuration
```bash
nest-cli config list                       # List all configuration
nest-cli config get <key>                  # Get specific config
nest-cli config set <key> <value>         # Set configuration
nest-cli config setup                      # Interactive setup
nest-cli config reset                      # Reset to defaults
```

### Workflow Management
```bash
nest-cli workflow list                     # List all workflows
nest-cli workflow get <id>                 # Get specific workflow
nest-cli workflow create <name> <type>     # Create workflow
nest-cli workflow update <id> <data>       # Update workflow
nest-cli workflow delete <id>              # Delete workflow
nest-cli workflow execute <id>             # Execute workflow
nest-cli workflow status <id>              # Get workflow status
```

### Project Management
```bash
nest-cli project list                      # List all projects
nest-cli project get <id>                  # Get specific project
nest-cli project create <name> <type>      # Create project
nest-cli project update <id> <data>        # Update project
nest-cli project delete <id>               # Delete project
nest-cli project workflows <id>            # Get project workflows
nest-cli project status <id>               # Get project status
nest-cli project stats <id>                # Get project statistics
```

### Policy Management
```bash
nest-cli policy list                       # List all policies
nest-cli policy get <id>                   # Get specific policy
nest-cli policy create <name> <type>       # Create policy
nest-cli policy update <id> <data>         # Update policy
nest-cli policy delete <id>                # Delete policy
nest-cli policy templates list             # List policy templates
```

### Role Management
```bash
nest-cli role list                         # List all roles
nest-cli role get <id>                     # Get specific role
nest-cli role create <name> <desc> <perms> # Create role
nest-cli role update <id> <data>           # Update role
nest-cli role delete <id>                  # Delete role
nest-cli role active                       # List active roles
nest-cli role assign <id> <workflow-id>    # Assign role to workflow
```

### Device Type Management
```bash
nest-cli device-type list                  # List device types
nest-cli device-type get <id>              # Get specific device type
nest-cli device-type create <id> <name>    # Create device type
nest-cli device-type update <id> <data>    # Update device type
nest-cli device-type delete <id>           # Delete device type
nest-cli device-type sync                  # Sync from GetApp API
nest-cli device-type policies <id>         # Get device type policies
```

### Version Approval
```bash
nest-cli approval pending                  # List pending approvals
nest-cli approval get <id>                 # Get specific approval
nest-cli approval create <project> <ver>   # Create approval request
nest-cli approval approve <id> [comment]   # Approve version
nest-cli approval reject <id> [reason]     # Reject version
nest-cli approval cancel <id>              # Cancel approval
nest-cli approval project <project-id>     # Get project approvals
```

### Monitoring
```bash
nest-cli monitoring dashboard              # Get dashboard metrics
nest-cli monitoring health                 # Get system health
nest-cli monitoring performance            # Get performance metrics
nest-cli monitoring activity               # Get activity logs
nest-cli monitoring alerts                 # List alerts
nest-cli monitoring alert acknowledge <id> # Acknowledge alert
```

### Admin Operations
```bash
nest-cli admin policies list               # List admin policies
nest-cli admin policies get <id>           # Get admin policy
nest-cli admin policies create <data>      # Create admin policy
nest-cli admin policies update <id> <data> # Update admin policy
nest-cli admin policies delete <id>        # Delete admin policy
nest-cli admin templates roles             # Get role templates
nest-cli admin stats organization          # Get organization stats
```

## 🎨 Output Formats

### Table Format (Default)
```bash
nest-cli project list
```
```
┌─────────┬──────────────┬──────────┬────────────┬─────────────────────┐
│ (index) │      id      │   name   │    type    │      createdAt      │
├─────────┼──────────────┼──────────┼────────────┼─────────────────────┤
│    0    │ 'proj-123'   │ 'Web App'│ 'web-app'  │ '2024-01-15T10:30:00Z' │
│    1    │ 'proj-456'   │ 'API'    │ 'api'      │ '2024-01-16T14:20:00Z' │
└─────────┴──────────────┴──────────┴────────────┴─────────────────────┘
```

### JSON Format
```bash
nest-cli project list --output json
```
```json
[
  {
    "id": "proj-123",
    "name": "Web App",
    "type": "web-app",
    "createdAt": "2024-01-15T10:30:00Z"
  }
]
```

### CSV Format
```bash
nest-cli project list --output csv
```
```csv
id,name,type,createdAt
proj-123,Web App,web-app,2024-01-15T10:30:00Z
proj-456,API,api,2024-01-16T14:20:00Z
```

## 🔧 Advanced Usage

### Global Options
```bash
nest-cli --token <jwt-token>              # Use specific token
nest-cli --output <json|table|csv>        # Set output format
nest-cli --verbose                         # Enable verbose output
nest-cli --quiet                           # Suppress output except errors
```

### Batch Operations
```bash
# Create multiple projects
for type in web-app api microservice; do
  nest-cli project create "Project $type" $type
done

# Export all data
nest-cli project list --output csv > projects.csv
nest-cli workflow list --output json > workflows.json
```

### Scripting
```bash
#!/bin/bash
# deploy-workflow.sh

# Login
nest-cli auth login admin password123

# Create project
nest-cli project create "My Web App" web-app

# Create workflow
nest-cli workflow create "Deploy Workflow" deployment

# Monitor status
nest-cli monitoring health
```

## 🧪 Testing

### Unit Tests
```bash
npm test
```

### Integration Tests
```bash
# Start the NestJS API server first
npm run start:dev

# Run CLI tests
npm run test:integration
```

## 📚 Examples

### Complete Workflow Example
```bash
# 1. Setup and login
nest-cli config setup
nest-cli auth login admin password123

# 2. Create a project
nest-cli project create "E-commerce App" web-app

# 3. Create a deployment workflow
nest-cli workflow create "Deploy to Production" deployment

# 4. Create a policy
nest-cli policy create "Production Policy" production

# 5. Create a role
nest-cli role create "Deployer" "Can deploy to production" '{"resource":"deploy","actions":["execute"]}'

# 6. Monitor the system
nest-cli monitoring dashboard
nest-cli monitoring health
```

### Development Workflow
```bash
# Check API health
nest-cli health

# List all projects
nest-cli project list

# Get specific project details
nest-cli project get proj-123

# Create a new workflow
nest-cli workflow create "Test Workflow" test

# Execute workflow
nest-cli workflow execute wf-456

# Monitor execution
nest-cli workflow status wf-456
```

## 🐛 Troubleshooting

### Common Issues

**Authentication Failed**
```bash
# Check if token is valid
nest-cli auth token validate

# Re-login
nest-cli auth logout
nest-cli auth login
```

**Connection Error**
```bash
# Check API health
nest-cli health

# Verify configuration
nest-cli config list

# Update base URL
nest-cli config set base-url http://localhost:3000
```

**Permission Denied**
```bash
# Check your role
nest-cli role list

# Verify permissions
nest-cli auth token show
```

### Debug Mode
```bash
# Enable verbose output
nest-cli --verbose project list

# Set debug environment
export DEBUG=true
nest-cli project list
```

## 📖 API Reference

The CLI tool supports all endpoints from the NestJS API:

- **Authentication**: 3 endpoints
- **Workflow Management**: 15 endpoints  
- **Project Management**: 12 endpoints
- **Policy Management**: 8 endpoints
- **Role Management**: 7 endpoints
- **Device Type Management**: 8 endpoints
- **Version Approval**: 7 endpoints
- **Monitoring**: 12 endpoints
- **Admin Operations**: 8 endpoints
- **Webhook Management**: 3 endpoints

**Total: 83 endpoints**

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Support

- **Documentation**: See this README
- **Issues**: Create an issue on GitHub
- **Discussions**: Use GitHub Discussions

---

**NestJS API CLI Tool v1.0.0** - Built with ❤️ by GetApp Workflows Team 