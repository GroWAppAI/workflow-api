# NestJS API CLI Tool - Implementation Plan

## Overview
Create a comprehensive CLI tool that can interact with all NestJS API endpoints, providing a user-friendly interface for testing, development, and administration tasks.

## 🎯 Goals
1. **Complete API Coverage** - Support all 142+ endpoints
2. **Authentication Management** - Handle JWT tokens and Keycloak SSO
3. **User-Friendly Interface** - Intuitive commands and help system
4. **Data Handling** - JSON input/output, file uploads, data validation
5. **Development & Testing** - Perfect for API testing and debugging

## 📋 Implementation Plan

### Phase 1: CLI Foundation (2-3 hours)
- [ ] Set up Node.js CLI project structure
- [ ] Implement command-line argument parsing
- [ ] Add configuration management (base URL, tokens, etc.)
- [ ] Create authentication system (JWT token management)
- [ ] Implement HTTP client with proper error handling
- [ ] Add colorized output and progress indicators

### Phase 2: Core Commands (3-4 hours)
- [ ] Authentication commands (`login`, `logout`, `token`)
- [ ] Health check commands (`health`, `status`)
- [ ] Help system (`help`, `list`, `info`)
- [ ] Configuration commands (`config`, `set`, `get`)

### Phase 3: API Endpoint Commands (4-5 hours)
- [ ] **Workflow Management** (`workflow list`, `workflow create`, etc.)
- [ ] **Project Management** (`project list`, `project create`, etc.)
- [ ] **Policy Management** (`policy list`, `policy create`, etc.)
- [ ] **Role Management** (`role list`, `role create`, etc.)
- [ ] **Device Type Management** (`device-type list`, `device-type sync`, etc.)
- [ ] **Version Approval** (`approval list`, `approval create`, etc.)
- [ ] **Monitoring** (`monitoring dashboard`, `monitoring health`, etc.)
- [ ] **Admin Operations** (`admin policies`, `admin stats`, etc.)

### Phase 4: Advanced Features (2-3 hours)
- [ ] **Batch Operations** - Execute multiple commands
- [ ] **Data Import/Export** - JSON/CSV file handling
- [ ] **Interactive Mode** - Shell-like interface
- [ ] **Scripting Support** - Execute command files
- [ ] **Output Formatting** - Table, JSON, CSV output
- [ ] **Auto-completion** - Command and parameter completion

### Phase 5: Testing & Documentation (1-2 hours)
- [ ] **Unit Tests** - Test all commands
- [ ] **Integration Tests** - Test with real API
- [ ] **Documentation** - Help files and examples
- [ ] **Examples** - Sample scripts and use cases

## 🏗️ Technical Architecture

### Project Structure
```
nestjs-api-cli/
├── src/
│   ├── commands/
│   │   ├── auth/
│   │   ├── workflow/
│   │   ├── project/
│   │   ├── policy/
│   │   ├── role/
│   │   ├── device-type/
│   │   ├── approval/
│   │   ├── monitoring/
│   │   └── admin/
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── api.service.ts
│   │   ├── config.service.ts
│   │   └── output.service.ts
│   ├── utils/
│   │   ├── http.util.ts
│   │   ├── validation.util.ts
│   │   └── formatting.util.ts
│   └── index.ts
├── package.json
├── tsconfig.json
└── README.md
```

### Dependencies
```json
{
  "commander": "^11.0.0",
  "inquirer": "^9.2.0",
  "axios": "^1.4.0",
  "chalk": "^5.3.0",
  "ora": "^7.0.1",
  "table": "^6.8.1",
  "yaml": "^2.3.0",
  "conf": "^10.0.3"
}
```

## 📊 Endpoint Categories & Commands

### 1. Authentication (3 endpoints)
```bash
# Commands
nest-cli auth login [username] [password]
nest-cli auth logout
nest-cli auth token [show|refresh|validate]
nest-cli auth callback [code]
```

### 2. Workflow Management (15 endpoints)
```bash
# Commands
nest-cli workflow list
nest-cli workflow create [name] [type]
nest-cli workflow get [id]
nest-cli workflow update [id] [data]
nest-cli workflow delete [id]
nest-cli workflow execute [id]
nest-cli workflow status [id]
nest-cli workflow steps [id]
nest-cli workflow templates list
nest-cli workflow templates create [name] [data]
nest-cli workflow templates get [id]
nest-cli workflow templates update [id] [data]
nest-cli workflow templates delete [id]
nest-cli workflow instances list
nest-cli workflow instances get [id]
```

### 3. Project Management (12 endpoints)
```bash
# Commands
nest-cli project list
nest-cli project create [name] [type]
nest-cli project get [id]
nest-cli project update [id] [data]
nest-cli project delete [id]
nest-cli project workflows [id]
nest-cli project status [id]
nest-cli project stats [id]
nest-cli project preview [type]
nest-cli project policies [type]
nest-cli project demo web-app
nest-cli project demo microservice
```

### 4. Policy Management (8 endpoints)
```bash
# Commands
nest-cli policy list
nest-cli policy create [name] [type]
nest-cli policy get [id]
nest-cli policy update [id] [data]
nest-cli policy delete [id]
nest-cli policy templates list
nest-cli policy templates create [name] [data]
nest-cli policy templates preview [data]
```

### 5. Role Management (7 endpoints)
```bash
# Commands
nest-cli role list
nest-cli role create [name] [description] [permissions]
nest-cli role get [id]
nest-cli role update [id] [data]
nest-cli role delete [id]
nest-cli role active
nest-cli role assign [id] [workflow-id]
```

### 6. Device Type Management (8 endpoints)
```bash
# Commands
nest-cli device-type list
nest-cli device-type sync
nest-cli device-type create [id] [name] [platform]
nest-cli device-type get [id]
nest-cli device-type update [id] [data]
nest-cli device-type delete [id]
nest-cli device-type policies [id]
nest-cli device-type create-policy [id] [policy-data]
```

### 7. Version Approval (7 endpoints)
```bash
# Commands
nest-cli approval pending
nest-cli approval create [project-id] [version] [device-type]
nest-cli approval get [id]
nest-cli approval approve [id] [comment]
nest-cli approval reject [id] [reason]
nest-cli approval cancel [id]
nest-cli approval project [project-id]
```

### 8. Monitoring (12 endpoints)
```bash
# Commands
nest-cli monitoring dashboard
nest-cli monitoring health
nest-cli monitoring performance
nest-cli monitoring activity
nest-cli monitoring alerts
nest-cli monitoring alert acknowledge [id]
nest-cli monitoring project metrics [id]
nest-cli monitoring project health [id]
nest-cli monitoring project activity [id]
nest-cli monitoring performance trends
nest-cli monitoring system status
nest-cli monitoring test alert
```

### 9. Admin Operations (8 endpoints)
```bash
# Commands
nest-cli admin policies list
nest-cli admin policies get [id]
nest-cli admin policies create [data]
nest-cli admin policies update [id] [data]
nest-cli admin policies delete [id]
nest-cli admin templates roles
nest-cli admin templates preview [data]
nest-cli admin stats organization
```

### 10. Webhook Management (3 endpoints)
```bash
# Commands
nest-cli webhook validate [url]
nest-cli webhook test [url]
nest-cli webhook health
```

## 🔧 Implementation Details

### Command Structure
```typescript
// Example: Role Management
@Command('role')
class RoleCommand {
  @Option('-t, --token <token>', 'JWT token')
  @Option('-o, --output <format>', 'Output format (json|table|csv)')
  
  @SubCommand('list')
  async list() {
    // List all roles
  }
  
  @SubCommand('create')
  @Argument('name', 'Role name')
  @Argument('description', 'Role description')
  async create(name: string, description: string) {
    // Create role
  }
}
```

### Authentication Flow
```typescript
class AuthService {
  async login(username: string, password: string): Promise<string> {
    // Keycloak login
    // Return JWT token
  }
  
  async validateToken(token: string): Promise<boolean> {
    // Validate JWT token
  }
  
  async refreshToken(token: string): Promise<string> {
    // Refresh JWT token
  }
}
```

### API Client
```typescript
class ApiService {
  constructor(private baseUrl: string, private token?: string) {}
  
  async get(endpoint: string): Promise<any> {
    // GET request with auth
  }
  
  async post(endpoint: string, data: any): Promise<any> {
    // POST request with auth
  }
  
  async put(endpoint: string, data: any): Promise<any> {
    // PUT request with auth
  }
  
  async delete(endpoint: string): Promise<any> {
    // DELETE request with auth
  }
}
```

## 📝 Usage Examples

### Basic Usage
```bash
# Login and get token
nest-cli auth login admin password123

# List all projects
nest-cli project list

# Create a new role
nest-cli role create "developer" "Development team member" '{"resource":"projects","actions":["read","write"]}'

# Create approval request
nest-cli approval create "project-123" "1.0.0" "ios-device"

# Monitor system health
nest-cli monitoring health
```

### Advanced Usage
```bash
# Batch operations
nest-cli batch execute commands.txt

# Interactive mode
nest-cli interactive

# Export data
nest-cli project list --output csv > projects.csv

# Script execution
nest-cli script deploy-workflow.js
```

## 🧪 Testing Strategy

### Unit Tests
- Test each command independently
- Mock API responses
- Test error handling
- Test data validation

### Integration Tests
- Test with real API endpoints
- Test authentication flow
- Test data persistence
- Test error scenarios

### E2E Tests
- Test complete workflows
- Test batch operations
- Test interactive mode
- Test file operations

## 📚 Documentation

### Help System
```bash
nest-cli --help
nest-cli auth --help
nest-cli project create --help
```

### Examples
- Basic usage examples
- Advanced workflow examples
- Scripting examples
- Troubleshooting guide

## 🚀 Deployment

### Installation
```bash
npm install -g nestjs-api-cli
```

### Configuration
```bash
nest-cli config set base-url http://localhost:3000
nest-cli config set keycloak-url https://keycloak.getapp.sh
```

### Updates
```bash
npm update -g nestjs-api-cli
```

## 📈 Success Metrics

- ✅ **Complete API Coverage** - All 142+ endpoints supported
- ✅ **Authentication Working** - JWT and Keycloak integration
- ✅ **User-Friendly** - Intuitive commands and help
- ✅ **Robust Error Handling** - Proper error messages and recovery
- ✅ **Comprehensive Testing** - Unit, integration, and E2E tests
- ✅ **Good Documentation** - Complete help system and examples

## 🎯 Next Steps

1. **Start Implementation** - Begin with CLI foundation
2. **Implement Core Commands** - Auth, health, help
3. **Add API Commands** - Workflow, project, policy management
4. **Add Advanced Features** - Batch operations, scripting
5. **Test & Document** - Comprehensive testing and documentation
6. **Deploy & Release** - Publish to npm

This CLI tool will provide a powerful, user-friendly interface for interacting with your NestJS API, making development, testing, and administration tasks much more efficient! 