# Dynamic Policy Management System Plan

## 🎯 **System Overview**

This plan implements a **dynamic policy management system** where admins can:
1. **Create, update, and delete roles** (stored in database)
2. **Manage policies based on device types** (from GetApp API)
3. **Assign roles to approval workflows**
4. **Connect users via Keycloak authentication** for version approvals

## 🏗️ **Architecture Components**

### **1. Role Management System**
- **Database Storage:** Custom roles stored in `roles` table
- **Admin Interface:** CRUD operations for roles
- **Role Assignment:** Assign roles to workflow stages
- **Permissions:** Role-based access control

### **2. Device Type Integration**
- **GetApp API:** Fetch device types from `https://api-getapp-dev.apps.getapp.sh/api/v1/device-types`
- **Policy Templates:** Create device-specific policy templates
- **Dynamic Mapping:** Map device types to workflow templates

### **3. Policy Management**
- **Device-Based Policies:** Create policies per device type
- **Role Assignment:** Assign custom roles to approval stages
- **Version Control:** Track policy versions and changes

### **4. Approval Workflow System**
- **Keycloak Integration:** User authentication for approvals
- **Version Management:** Track app versions requiring approval
- **Role-Based Approvals:** Different roles for different approval stages

## 📋 **Implementation Plan**

### **Phase 1: Database Schema Updates**

#### **1.1 Roles Table**
```sql
CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  permissions JSONB,
  is_active BOOLEAN DEFAULT true,
  created_by VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### **1.2 Device Types Table**
```sql
CREATE TABLE device_types (
  id SERIAL PRIMARY KEY,
  device_type_id VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  platform VARCHAR(50),
  capabilities JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### **1.3 Policy Device Mappings Table**
```sql
CREATE TABLE policy_device_mappings (
  id SERIAL PRIMARY KEY,
  policy_id INTEGER REFERENCES project_policies(id),
  device_type_id VARCHAR(100) NOT NULL,
  workflow_template_id INTEGER REFERENCES policy_templates(id),
  approval_roles JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### **1.4 Version Approvals Table**
```sql
CREATE TABLE version_approvals (
  id SERIAL PRIMARY KEY,
  project_id VARCHAR(100) NOT NULL,
  version VARCHAR(50) NOT NULL,
  device_type_id VARCHAR(100) NOT NULL,
  approval_status VARCHAR(50) DEFAULT 'pending',
  required_approvals JSONB,
  completed_approvals JSONB,
  created_by VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### **Phase 2: API Endpoints Implementation**

#### **2.1 Role Management Endpoints**

```typescript
// GET /api/admin/roles - List all roles
// POST /api/admin/roles - Create new role
// PUT /api/admin/roles/:id - Update role
// DELETE /api/admin/roles/:id - Delete role
// GET /api/admin/roles/:id - Get role details
```

#### **2.2 Device Type Management Endpoints**

```typescript
// GET /api/admin/device-types - List device types (from GetApp API)
// POST /api/admin/device-types/sync - Sync device types from GetApp
// GET /api/admin/device-types/:id/policies - Get policies for device type
// POST /api/admin/device-types/:id/policies - Create policy for device type
```

#### **2.3 Policy Management Endpoints**

```typescript
// GET /api/admin/policies - List all policies
// POST /api/admin/policies - Create new policy
// PUT /api/admin/policies/:id - Update policy
// DELETE /api/admin/policies/:id - Delete policy
// GET /api/admin/policies/:id - Get policy details
// POST /api/admin/policies/:id/assign-roles - Assign roles to policy
```

#### **2.4 Version Approval Endpoints**

```typescript
// GET /api/approvals/pending - List pending approvals
// POST /api/approvals/:id/approve - Approve version
// POST /api/approvals/:id/reject - Reject version
// GET /api/approvals/:id - Get approval details
```

### **Phase 3: Service Layer Implementation**

#### **3.1 Role Management Service**

```typescript
@Injectable()
export class RoleManagementService {
  async createRole(roleData: CreateRoleDto): Promise<Role>
  async updateRole(id: string, roleData: UpdateRoleDto): Promise<Role>
  async deleteRole(id: string): Promise<void>
  async listRoles(): Promise<Role[]>
  async getRoleById(id: string): Promise<Role>
  async assignRoleToWorkflow(roleId: string, workflowId: string): Promise<void>
}
```

#### **3.2 Device Type Service**

```typescript
@Injectable()
export class DeviceTypeService {
  async syncDeviceTypesFromGetApp(token: string): Promise<DeviceType[]>
  async getDeviceTypes(): Promise<DeviceType[]>
  async getDeviceTypeById(id: string): Promise<DeviceType>
  async createPolicyForDeviceType(deviceTypeId: string, policyData: any): Promise<Policy>
  async getPoliciesForDeviceType(deviceTypeId: string): Promise<Policy[]>
}
```

#### **3.3 Policy Management Service**

```typescript
@Injectable()
export class PolicyManagementService {
  async createPolicy(policyData: CreatePolicyDto): Promise<Policy>
  async updatePolicy(id: string, policyData: UpdatePolicyDto): Promise<Policy>
  async deletePolicy(id: string): Promise<void>
  async assignRolesToPolicy(policyId: string, roleIds: string[]): Promise<void>
  async getPolicyByDeviceType(deviceTypeId: string): Promise<Policy>
}
```

#### **3.4 Version Approval Service**

```typescript
@Injectable()
export class VersionApprovalService {
  async createApprovalRequest(approvalData: CreateApprovalDto): Promise<VersionApproval>
  async approveVersion(approvalId: string, userId: string, role: string): Promise<void>
  async rejectVersion(approvalId: string, userId: string, reason: string): Promise<void>
  async getPendingApprovals(userId: string): Promise<VersionApproval[]>
  async getApprovalDetails(approvalId: string): Promise<VersionApproval>
}
```

### **Phase 4: GetApp API Integration**

#### **4.1 Device Types API Integration**

```typescript
// In GetAppApiService
async getDeviceTypes(accessToken: string): Promise<DeviceType[]> {
  try {
    const response = await this.httpClient.get('/api/v1/device-types', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    return response.data;
  } catch (error) {
    this.logger.error('Failed to retrieve device types from GetApp API', error);
    throw new HttpException(
      'Failed to retrieve device types from GetApp API', 
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  }
}
```

#### **4.2 Device Type Sync Service**

```typescript
@Injectable()
export class DeviceTypeSyncService {
  async syncDeviceTypes(): Promise<void> {
    // 1. Get GetApp token
    const token = await this.getGetAppToken();
    
    // 2. Fetch device types from GetApp API
    const deviceTypes = await this.getAppApiService.getDeviceTypes(token);
    
    // 3. Sync to local database
    for (const deviceType of deviceTypes) {
      await this.deviceTypeRepository.save({
        device_type_id: deviceType.id,
        name: deviceType.name,
        description: deviceType.description,
        platform: deviceType.platform,
        capabilities: deviceType.capabilities,
        is_active: true
      });
    }
  }
}
```

### **Phase 5: Keycloak Integration for Approvals**

#### **5.1 Approval Authentication**

```typescript
@Injectable()
export class ApprovalAuthService {
  async validateUserForApproval(userId: string, approvalId: string): Promise<boolean> {
    // 1. Get approval details
    const approval = await this.versionApprovalService.getApprovalDetails(approvalId);
    
    // 2. Get user roles from Keycloak
    const userRoles = await this.keycloakService.getUserRoles(userId);
    
    // 3. Check if user has required role for approval
    const requiredRoles = approval.required_approvals;
    return userRoles.some(role => requiredRoles.includes(role));
  }
}
```

#### **5.2 Approval Workflow Integration**

```typescript
@Post('approvals/:id/approve')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
async approveVersion(
  @Param('id') approvalId: string,
  @User() user: UserInfo,
  @Body() approvalData: any
): Promise<any> {
  // 1. Validate user can approve
  const canApprove = await this.approvalAuthService.validateUserForApproval(
    user.id, 
    approvalId
  );
  
  if (!canApprove) {
    throw new UnauthorizedException('User does not have permission to approve this version');
  }
  
  // 2. Process approval
  await this.versionApprovalService.approveVersion(
    approvalId, 
    user.id, 
    user.role
  );
  
  // 3. Trigger next workflow stage
  await this.workflowService.triggerNextStage(approvalId);
  
  return { success: true, message: 'Version approved successfully' };
}
```

## 🔄 **Workflow Process**

### **1. Admin Role Management**
1. **Admin creates roles** via `/api/admin/roles`
2. **Roles stored** in database with permissions
3. **Roles assigned** to workflow stages

### **2. Device Type Integration**
1. **Sync device types** from GetApp API
2. **Create policy templates** per device type
3. **Map device types** to workflow templates

### **3. Policy Creation**
1. **Admin selects device type** from GetApp API
2. **Creates policy** with device-specific workflows
3. **Assigns roles** to approval stages
4. **Saves policy** to database

### **4. Version Approval Process**
1. **New version created** for app project
2. **System creates approval request** with required roles
3. **Users authenticate** via Keycloak
4. **Role-based approvals** processed
5. **Version deployed** after all approvals

## 📊 **API Endpoints Summary**

### **Role Management (5 endpoints)**
- `GET /api/admin/roles` - List roles
- `POST /api/admin/roles` - Create role
- `PUT /api/admin/roles/:id` - Update role
- `DELETE /api/admin/roles/:id` - Delete role
- `GET /api/admin/roles/:id` - Get role details

### **Device Type Management (4 endpoints)**
- `GET /api/admin/device-types` - List device types
- `POST /api/admin/device-types/sync` - Sync from GetApp
- `GET /api/admin/device-types/:id/policies` - Get policies
- `POST /api/admin/device-types/:id/policies` - Create policy

### **Policy Management (6 endpoints)**
- `GET /api/admin/policies` - List policies
- `POST /api/admin/policies` - Create policy
- `PUT /api/admin/policies/:id` - Update policy
- `DELETE /api/admin/policies/:id` - Delete policy
- `GET /api/admin/policies/:id` - Get policy details
- `POST /api/admin/policies/:id/assign-roles` - Assign roles

### **Version Approval (4 endpoints)**
- `GET /api/approvals/pending` - List pending approvals
- `POST /api/approvals/:id/approve` - Approve version
- `POST /api/approvals/:id/reject` - Reject version
- `GET /api/approvals/:id` - Get approval details

## 🔗 **External API Integrations**

### **GetApp API**
- **Device Types:** `GET /api/v1/device-types`
- **Authentication:** Bearer token required
- **Sync Process:** Periodic sync of device types

### **Keycloak SSO**
- **User Authentication:** For approval workflows
- **Role Validation:** Check user roles for approvals
- **Token Management:** JWT tokens for API access

## 🎯 **Implementation Steps**

### **Step 1: Database Schema**
1. Create new tables for roles, device types, policy mappings
2. Add version approvals table
3. Update existing tables with new relationships

### **Step 2: API Development**
1. Implement role management endpoints
2. Create device type sync service
3. Build policy management with device types
4. Add version approval endpoints

### **Step 3: GetApp Integration**
1. Add device types API call
2. Implement sync service
3. Create device type to policy mapping

### **Step 4: Keycloak Integration**
1. Add approval authentication
2. Implement role-based approval logic
3. Connect to workflow system

### **Step 5: Testing & Validation**
1. Test role management
2. Validate device type sync
3. Test approval workflows
4. End-to-end testing

## 🚀 **Expected Outcomes**

### **For Admins:**
- ✅ Create and manage custom roles
- ✅ Sync device types from GetApp API
- ✅ Create device-specific policies
- ✅ Assign roles to approval stages
- ✅ Monitor approval workflows

### **For Users:**
- ✅ Authenticate via Keycloak for approvals
- ✅ See pending approvals based on their roles
- ✅ Approve/reject versions with proper permissions
- ✅ Track approval status and history

### **For System:**
- ✅ Dynamic policy creation based on device types
- ✅ Role-based approval workflows
- ✅ Integration with GetApp API for device types
- ✅ Keycloak authentication for secure approvals
- ✅ Version control and deployment tracking

This system provides a **complete dynamic policy management solution** that integrates device types from GetApp API with custom role management and Keycloak-based approval workflows! 🎯 