import { WorkflowTemplateDef } from './base-template';

export interface DeviceTarget {
  type: 'mobile' | 'web' | 'desktop' | 'tablet' | 'smartwatch' | 'iot';
  platform?: string; // iOS, Android, Windows, macOS, Linux, etc.
  version?: string;
  specifications?: Record<string, any>;
}

export interface UserRole {
  roleId: string;
  roleName: string;
  permissions: string[];
  deviceAccess: DeviceTarget[];
  workflow_access: string[]; // Which workflows this role can access
}

export interface ProjectUser {
  userId: string;
  email: string;
  name: string;
  roles: string[]; // Role IDs
  deviceAssignments: DeviceTarget[];
  active: boolean;
}

export interface WorkflowConnection {
  targetWorkflowCategory: string;
  triggerCondition: string;
  dataMapping: Record<string, string>;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export const projectOwnerEnhancedWorkflowTemplate: WorkflowTemplateDef = {
  description: 'Enhanced Product Owner workflow for version management, user/role administration, and cross-workflow orchestration',
  stages: [
    {
      id: 'version-initialization',
      type: 'intake',
      roles: ['product-owner', 'release-manager'],
      action: 'initialize-version',
      target: 'version-management-system',
      message: 'New version {{version}} initialized for project {{project_name}} - Setting up user roles and device targets',
      timeoutHours: 2,
      when: { status: 'version_created' },
      metadata: {
        requires: ['version_number', 'project_type', 'target_devices', 'user_roles'],
        outputs: ['version_id', 'initialized_roles', 'device_targets']
      }
    },
    {
      id: 'inherit-policy-configuration',
      type: 'agent_action',
      roles: ['policy-system', 'configuration-manager'],
      action: 'inherit-policy',
      target: 'policy-engine',
      message: 'Inheriting policy configuration for project type {{project_type}} - Loading role templates and device policies',
      timeoutHours: 1,
      when: { status: 'version_initialized' },
      metadata: {
        policyInheritance: {
          source: 'project_policy_by_type',
          fields: ['default_roles', 'security_settings', 'device_policies', 'workflow_connections'],
          customization_allowed: true
        }
      }
    },
    {
      id: 'define-users-and-roles',
      type: 'approval',
      roles: ['product-owner'],
      action: 'configure-access',
      target: 'user-management-interface',
      message: 'Configure users, roles, and device access for version {{version}} - Define who can access what on which devices',
      timeoutHours: 48,
      when: { status: 'policy_inherited' },
      metadata: {
        configurationSchema: {
          users: 'ProjectUser[]',
          roles: 'UserRole[]',
          deviceTargets: 'DeviceTarget[]',
          workflowConnections: 'WorkflowConnection[]'
        },
        validationRules: {
          minRoles: 1,
          maxUsersPerRole: 50,
          requiredDeviceTypes: ['web'], // At least web must be supported
          mandatoryWorkflows: ['dev-workflow-on-project'] // Must connect to dev workflow
        }
      }
    },
    {
      id: 'validate-device-compatibility',
      type: 'agent_action',
      roles: ['device-compatibility-system', 'qa-automation'],
      action: 'validate-devices',
      target: 'device-testing-farm',
      message: 'Validating device compatibility for defined targets - Testing {{device_count}} device configurations',
      timeoutHours: 6,
      when: { status: 'users_roles_defined' },
      metadata: {
        testingSuite: {
          compatibility_tests: true,
          performance_benchmarks: true,
          security_validation: true,
          accessibility_checks: true
        }
      }
    },
    {
      id: 'establish-workflow-connections',
      type: 'agent_action',
      roles: ['workflow-orchestrator', 'integration-system'],
      action: 'connect-workflows',
      target: 'workflow-registry',
      message: 'Establishing connections to related workflows - Linking {{connection_count}} workflow dependencies',
      timeoutHours: 3,
      when: { status: 'devices_validated' },
      metadata: {
        connectionTypes: {
          triggers: 'WebhookTrigger[]',
          data_flow: 'DataMapping[]',
          error_handling: 'ErrorHandlingConfig',
          monitoring: 'MonitoringConfig'
        }
      }
    },
    {
      id: 'stakeholder-approval',
      type: 'approval',
      roles: ['product-owner', 'stakeholder', 'security-reviewer'],
      action: 'approve-configuration',
      target: 'approval-dashboard',
      message: 'Review and approve user/role/device configuration for version {{version}} - {{user_count}} users, {{role_count}} roles, {{device_count}} device types',
      timeoutHours: 72,
      when: { status: 'workflows_connected' },
      metadata: {
        approvalScope: {
          user_access_matrix: true,
          device_security_policies: true,
          workflow_integration_map: true,
          compliance_checklist: true
        }
      }
    },
    {
      id: 'deploy-user-configuration',
      type: 'agent_action',
      roles: ['deployment-system', 'identity-provider'],
      action: 'deploy-config',
      target: 'identity-management-system',
      message: 'Deploying user and role configuration to identity providers and device management systems',
      timeoutHours: 2,
      when: { status: 'stakeholder_approved' },
      metadata: {
        deploymentTargets: [
          'active_directory',
          'device_management_platform',
          'application_security_gateway',
          'monitoring_dashboard'
        ]
      }
    },
    {
      id: 'trigger-connected-workflows',
      type: 'agent_action',
      roles: ['workflow-orchestrator'],
      action: 'trigger-workflows',
      target: 'connected-workflows',
      message: 'Triggering connected workflows for version {{version}} - Starting {{workflow_count}} related processes',
      timeoutHours: 1,
      when: { status: 'config_deployed' },
      metadata: {
        triggerSequence: {
          parallel: ['dev-workflow-on-project', 'qa-workflow-on-project'],
          sequential: ['deploy-workflow-on-project'],
          conditional: ['security-review-workflow', 'compliance-workflow']
        }
      }
    },
    {
      id: 'version-test-execution',
      type: 'agent_action',
      roles: ['test-automation', 'version-manager'],
      action: 'execute-version-tests',
      target: 'testing-environment',
      message: 'Executing comprehensive version tests - {{test_count}} test scenarios across {{device_count}} device types',
      timeoutHours: 8,
      when: { status: 'workflows_triggered' },
      metadata: {
        testTypes: {
          user_role_tests: 'Test user permissions and role assignments',
          device_compatibility_tests: 'Test functionality across target devices',
          workflow_integration_tests: 'Test connections between workflows',
          end_to_end_tests: 'Complete user journey testing',
          performance_tests: 'Load and performance testing',
          security_tests: 'Security and penetration testing'
        }
      }
    },
    {
      id: 'collect-test-results',
      type: 'agent_action',
      roles: ['test-reporter', 'analytics-system'],
      action: 'aggregate-results',
      target: 'test-results-dashboard',
      message: 'Collecting and analyzing test results from all connected workflows and device targets',
      timeoutHours: 2,
      when: { status: 'tests_executed' },
      metadata: {
        reportingMetrics: {
          pass_rate: 'percentage',
          device_coverage: 'device_type_coverage',
          workflow_success_rate: 'workflow_completion_rate',
          user_experience_score: 'ux_metrics',
          performance_benchmarks: 'performance_data'
        }
      }
    },
    {
      id: 'product-owner-review',
      type: 'approval',
      roles: ['product-owner'],
      action: 'review-version',
      target: 'version-dashboard',
      message: 'Review version {{version}} test results and make go/no-go decision - {{success_rate}}% success rate across {{total_tests}} tests',
      timeoutHours: 24,
      when: { status: 'results_collected' },
      metadata: {
        decisionCriteria: {
          min_success_rate: 95,
          max_critical_issues: 0,
          min_device_coverage: 90,
          required_workflow_completions: ['dev-workflow-on-project', 'qa-workflow-on-project']
        }
      }
    },
    {
      id: 'version-approval-notification',
      type: 'notify',
      roles: ['development-team', 'qa-team', 'stakeholders', 'deployment-team'],
      action: 'notify',
      target: 'notification-channels',
      message: 'Version {{version}} {{decision}} by Product Owner - {{summary}} | Next steps: {{next_actions}}',
      timeoutHours: 1,
      when: { status: 'po_reviewed' },
      metadata: {
        notificationChannels: ['slack', 'email', 'dashboard', 'mobile_app'],
        includedData: {
          test_summary: true,
          user_role_changes: true,
          device_compatibility_report: true,
          workflow_execution_status: true,
          next_steps: true
        }
      }
    },
    {
      id: 'update-project-metadata',
      type: 'agent_action',
      roles: ['project-manager', 'metadata-system'],
      action: 'update-metadata',
      target: 'project-repository',
      message: 'Updating project metadata with version {{version}} configuration and test results',
      timeoutHours: 1,
      when: { status: 'notifications_sent' },
      metadata: {
        metadataUpdates: {
          version_history: true,
          user_role_evolution: true,
          device_support_matrix: true,
          workflow_dependency_graph: true,
          test_coverage_report: true
        }
      }
    }
  ],
  metadata: {
    workflowType: 'project-owner-enhanced',
    inheritanceSource: 'project_policy',
    connectedWorkflows: [
      'dev-workflow-on-project',
      'qa-workflow-on-project',
      'deploy-workflow-on-project',
      'security-workflow-on-project'
    ],
    versionTrigger: true,
    deviceManagement: true,
    userRoleManagement: true
  }
};

// Configuration schema for the enhanced workflow
export interface ProjectOwnerWorkflowConfig {
  version: string;
  projectType: string;
  users: ProjectUser[];
  roles: UserRole[];
  deviceTargets: DeviceTarget[];
  workflowConnections: WorkflowConnection[];
  testConfiguration: {
    enabledTestTypes: string[];
    deviceCoverage: number; // percentage
    minSuccessRate: number; // percentage
    maxExecutionTime: number; // hours
  };
  notificationSettings: {
    channels: string[];
    recipients: string[];
    includeDetailedReports: boolean;
  };
}

// Default configuration template
export const defaultProjectOwnerConfig: Partial<ProjectOwnerWorkflowConfig> = {
  roles: [
    {
      roleId: 'project-viewer',
      roleName: 'Project Viewer',
      permissions: ['view_project', 'view_reports'],
      deviceAccess: [{ type: 'web' }, { type: 'mobile' }],
      workflow_access: ['dev-workflow-on-project']
    },
    {
      roleId: 'project-contributor',
      roleName: 'Project Contributor',
      permissions: ['view_project', 'edit_content', 'view_reports', 'trigger_tests'],
      deviceAccess: [{ type: 'web' }, { type: 'mobile' }, { type: 'desktop' }],
      workflow_access: ['dev-workflow-on-project', 'qa-workflow-on-project']
    },
    {
      roleId: 'project-admin',
      roleName: 'Project Administrator',
      permissions: ['*'], // All permissions
      deviceAccess: [{ type: 'web' }, { type: 'mobile' }, { type: 'desktop' }, { type: 'tablet' }],
      workflow_access: ['*'] // All workflows
    }
  ],
  deviceTargets: [
    { type: 'web', platform: 'chrome', version: 'latest' },
    { type: 'mobile', platform: 'iOS', version: '17+' },
    { type: 'mobile', platform: 'Android', version: '13+' },
    { type: 'desktop', platform: 'Windows', version: '11' }
  ],
  testConfiguration: {
    enabledTestTypes: [
      'user_role_tests',
      'device_compatibility_tests',
      'workflow_integration_tests',
      'end_to_end_tests'
    ],
    deviceCoverage: 90,
    minSuccessRate: 95,
    maxExecutionTime: 8
  },
  notificationSettings: {
    channels: ['slack', 'email'],
    recipients: ['product-owner', 'dev-lead', 'qa-lead'],
    includeDetailedReports: true
  }
}; 