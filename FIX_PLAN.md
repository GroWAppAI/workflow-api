# GetApp Workflow API - Fix Plan

## 🚨 Critical Issues Identified

### 1. **Dependency Injection Issues**
- **StructuredLogger** not available in WorkflowModule context
- **JwtService** not available in WorkflowModule context  
- **GetAppApiService** not available in WorkflowModule context

### 2. **N8N Configuration Issues**
- **N8N API Keys** configuration error (getter property issue)
- **N8N URL** connectivity issues (`n8n.getapp.sh` not resolving)

### 3. **Port Conflicts**
- **Port 3000** already in use by multiple processes

### 4. **Database Migration Issues**
- **TypeORM** migration conflicts and schema inconsistencies

## 📋 Fix Plan

### Phase 1: Fix Dependency Injection (Priority: CRITICAL)

#### 1.1 Fix WorkflowModule Dependencies
```typescript
// src/workflow/workflow.module.ts
@Module({
  imports: [
    AuthModule, // This should provide JwtService and GetAppApiService
    LoggingModule, // This should provide StructuredLogger
    TypeOrmModule.forFeature([...]),
  ],
  // Ensure all services are properly exported
})
```

#### 1.2 Fix Service Injections
```typescript
// src/workflow/workflow.service.ts
constructor(
  private configService: ConfigService,
  private readonly n8nService: N8nService,
  private readonly authContext: AuthContextService,
  private readonly structuredLogger: StructuredLogger, // Remove @Inject decorator
  @InjectRepository(WorkflowTemplate)
  private workflowTemplateRepository: Repository<WorkflowTemplate>,
  @InjectRepository(WorkflowMapping)
  private workflowMappingRepository: Repository<WorkflowMapping>,
) {}
```

### Phase 2: Fix N8N Configuration (Priority: HIGH)

#### 2.1 Fix N8N API Keys Configuration
```typescript
// src/config/keys.ts
export const N8N_API_KEYS: Record<string, string> = {};

// Initialize with proper setter
export const setN8nApiKey = (key: string, value: string) => {
  N8N_API_KEYS[key] = value;
};

// Set the API key
setN8nApiKey('getapp-workflow-key', process.env.N8N_API_KEY || '');
```

#### 2.2 Fix N8N URL Configuration
```typescript
// src/config/keys.ts
export const getN8nUrl = (): string => {
  return process.env.N8N_URL || 'https://n8n.apps.getapp.sh';
};
```

### Phase 3: Fix Port Conflicts (Priority: MEDIUM)

#### 3.1 Kill Existing Processes
```bash
# Kill all existing Node.js processes
pkill -f "npm run start:dev"
pkill -f "node.*dist/main"
pkill -f "node.*src/main"

# Check for processes using port 3000
lsof -ti:3000 | xargs kill -9
```

#### 3.2 Add Port Configuration
```typescript
// src/main.ts
const port = process.env.PORT || 3000;
await app.listen(port);
```

### Phase 4: Fix Database Issues (Priority: MEDIUM)

#### 4.1 Reset Database Migrations
```bash
# Drop and recreate database
psql -U postgres -d postgres -c "DROP DATABASE IF EXISTS workflow_db;"
psql -U postgres -d postgres -c "CREATE DATABASE workflow_db;"

# Run fresh migrations
npm run migration:run
```

#### 4.2 Fix Entity Relationships
```typescript
// Ensure all entities have proper relationships
@Entity('policy_templates')
export class PolicyTemplate {
  @OneToMany(() => TemplateStep, step => step.template)
  steps: TemplateStep[];
}
```

### Phase 5: Environment Configuration (Priority: HIGH)

#### 5.1 Create Environment File
```bash
# .env
N8N_URL=https://n8n.apps.getapp.sh
N8N_API_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4OGRmMDAzMy05NWE5LTQ4MGMtYjE0NS02MjU0OGExYTg4YjQiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzUzNzc3NjYyfQ.meeknKmtr7a8qLwu4e-dZHyumQTHmGqhP6oym9lrRCw
JWT_SECRET=your-super-secret-jwt-key-change-in-production
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=password
POSTGRES_DB=workflow_db
```

### Phase 6: Testing and Validation (Priority: HIGH)

#### 6.1 Create Health Check Endpoint
```typescript
// src/workflow/controllers/monitoring.controller.ts
@Get('health')
async getHealth() {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    services: {
      database: 'connected',
      n8n: await this.checkN8nHealth(),
      auth: 'configured'
    }
  };
}
```

#### 6.2 Create Startup Validation
```typescript
// src/main.ts
async function validateStartup() {
  // Check database connection
  // Check N8N connectivity
  // Check environment variables
  // Check port availability
}
```

## 🛠️ Implementation Steps

### Step 1: Fix Dependencies (Immediate)
1. Update `WorkflowModule` imports
2. Fix service injections
3. Ensure proper module exports

### Step 2: Fix Configuration (Immediate)
1. Fix N8N API keys configuration
2. Update N8N URL settings
3. Create proper environment setup

### Step 3: Clean Environment (Immediate)
1. Kill all existing processes
2. Clear port conflicts
3. Reset database if needed

### Step 4: Test and Validate (After fixes)
1. Start server with proper configuration
2. Run health checks
3. Test API endpoints
4. Validate authentication flow

## 🎯 Success Criteria

- ✅ Server starts without dependency injection errors
- ✅ All API endpoints are accessible
- ✅ N8N integration works properly
- ✅ Database connections are stable
- ✅ Authentication flow works correctly
- ✅ All test suites pass

## 🚀 Quick Fix Commands

```bash
# 1. Kill all processes
pkill -f "npm run start:dev" && pkill -f "node.*dist/main"

# 2. Clear port
lsof -ti:3000 | xargs kill -9

# 3. Set environment variables
export N8N_URL=https://n8n.apps.getapp.sh
export N8N_API_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4OGRmMDAzMy05NWE5LTQ4MGMtYjE0NS02MjU0OGExYTg4YjQiLCJpc3MiOiJuOG4iLCJhdWQiOiJwdWJsaWMtYXBpIiwiaWF0IjoxNzUzNzc3NjYyfQ.meeknKmtr7a8qLwu4e-dZHyumQTHmGqhP6oym9lrRCw
export JWT_SECRET=your-super-secret-jwt-key-change-in-production

# 4. Start server
npm run start:dev
```

## 📊 Progress Tracking

- [ ] Fix dependency injection issues
- [ ] Fix N8N configuration
- [ ] Resolve port conflicts
- [ ] Fix database migrations
- [ ] Test all endpoints
- [ ] Validate authentication flow
- [ ] Run comprehensive test suite 