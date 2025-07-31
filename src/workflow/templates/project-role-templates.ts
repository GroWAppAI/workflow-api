import { WorkflowTemplateDef } from './base-template';
import { 
  templatePolicyWorkflowTemplate,
  templateRejectionWorkflowTemplate,
  emergencyTemplateApprovalTemplate
} from './template-policy-workflow';
import { 
  projectOwnerEnhancedWorkflowTemplate,
  ProjectOwnerWorkflowConfig,
  defaultProjectOwnerConfig
} from './project-owner-enhanced-workflow';

export const devWorkflowTemplate: WorkflowTemplateDef = {
  description: 'Development workflow for code changes, testing, and deployment to dev environment',
  stages: [
    {
      id: 'code-review-request',
      type: 'notify',
      roles: ['dev-lead', 'senior-dev'],
      action: 'notify',
      target: 'slack',
      message: 'New code review request from {{developer}}',
      timeoutHours: 2,
      when: { status: 'pending_review' },
    },
    {
      id: 'dev-approval',
      type: 'approval',
      roles: ['dev-lead', 'senior-dev'],
      action: 'approve',
      target: 'pull-request',
      message: 'Please review code changes and approve for dev deployment',
      timeoutHours: 24,
      when: { status: 'review_requested' },
    },
    {
      id: 'run-dev-tests',
      type: 'agent_action',
      roles: ['ci-system'],
      action: 'run-tests',
      target: 'dev-environment',
      message: 'Running unit tests and integration tests',
      timeoutHours: 1,
      when: { status: 'dev_approved' },
    },
    {
      id: 'deploy-to-dev',
      type: 'agent_action',
      roles: ['ci-system'],
      action: 'deploy',
      target: 'dev-environment',
      message: 'Deploying to development environment',
      timeoutHours: 1,
      when: { status: 'tests_passed' },
    },
    {
      id: 'notify-dev-complete',
      type: 'notify',
      roles: ['developer', 'dev-lead'],
      action: 'notify',
      target: 'slack',
      message: 'Development deployment completed successfully',
      timeoutHours: 24,
      when: { status: 'dev_deployed' },
    },
  ],
};

export const qaWorkflowTemplate: WorkflowTemplateDef = {
  description: 'QA workflow for testing, validation, and quality assurance',
  stages: [
    {
      id: 'qa-assignment',
      type: 'notify',
      roles: ['qa-lead'],
      action: 'notify',
      target: 'email',
      message: 'New build ready for QA testing: {{build_version}}',
      timeoutHours: 2,
      when: { status: 'ready_for_qa' },
    },
    {
      id: 'automated-qa-tests',
      type: 'agent_action',
      roles: ['qa-automation'],
      action: 'run-qa-suite',
      target: 'qa-environment',
      message: 'Running automated QA test suite',
      timeoutHours: 4,
      when: { status: 'qa_assigned' },
    },
    {
      id: 'manual-qa-testing',
      type: 'approval',
      roles: ['qa-tester', 'qa-lead'],
      action: 'test-and-approve',
      target: 'application',
      message: 'Please perform manual testing and sign off',
      timeoutHours: 48,
      when: { status: 'automated_tests_passed' },
    },
    {
      id: 'qa-sign-off',
      type: 'approval',
      roles: ['qa-lead'],
      action: 'approve',
      target: 'release',
      message: 'Final QA sign-off for release candidate',
      timeoutHours: 24,
      when: { status: 'manual_testing_complete' },
    },
    {
      id: 'notify-qa-complete',
      type: 'notify',
      roles: ['developer', 'qa-lead', 'product-owner'],
      action: 'notify',
      target: 'slack',
      message: 'QA testing completed - Ready for next stage',
      timeoutHours: 24,
      when: { status: 'qa_approved' },
    },
  ],
};

export const productOwnerWorkflowTemplate: WorkflowTemplateDef = {
  description: 'Product Owner workflow for feature approval and business validation',
  stages: [
    {
      id: 'feature-review-request',
      type: 'notify',
      roles: ['product-owner'],
      action: 'notify',
      target: 'email',
      message: 'New feature ready for product review: {{feature_name}}',
      timeoutHours: 4,
      when: { status: 'ready_for_po_review' },
    },
    {
      id: 'business-requirements-check',
      type: 'approval',
      roles: ['product-owner'],
      action: 'validate',
      target: 'requirements',
      message: 'Please validate feature meets business requirements',
      timeoutHours: 72,
      when: { status: 'po_notified' },
    },
    {
      id: 'stakeholder-demo',
      type: 'approval',
      roles: ['product-owner', 'stakeholder'],
      action: 'demo-approve',
      target: 'feature',
      message: 'Demo feature to stakeholders and get approval',
      timeoutHours: 168, // 1 week
      when: { status: 'requirements_validated' },
    },
    {
      id: 'go-no-go-decision',
      type: 'approval',
      roles: ['product-owner'],
      action: 'approve',
      target: 'release',
      message: 'Final go/no-go decision for production release',
      timeoutHours: 48,
      when: { status: 'stakeholder_approved' },
    },
    {
      id: 'notify-po-decision',
      type: 'notify',
      roles: ['dev-lead', 'qa-lead', 'deploy-team'],
      action: 'notify',
      target: 'slack',
      message: 'Product Owner decision: {{decision}} - {{comments}}',
      timeoutHours: 24,
      when: { status: 'po_decided' },
    },
  ],
};

export const deployWorkflowTemplate: WorkflowTemplateDef = {
  description: 'Deployment workflow for production releases and rollback procedures',
  stages: [
    {
      id: 'pre-deployment-checks',
      type: 'agent_action',
      roles: ['deploy-system'],
      action: 'pre-deployment-validation',
      target: 'production-environment',
      message: 'Running pre-deployment health checks and validations',
      timeoutHours: 1,
      when: { status: 'ready_for_deploy' },
    },
    {
      id: 'deployment-approval',
      type: 'approval',
      roles: ['deploy-lead', 'sre-lead'],
      action: 'approve',
      target: 'production-deployment',
      message: 'Approve production deployment - {{release_version}}',
      timeoutHours: 4,
      when: { status: 'pre_checks_passed' },
    },
    {
      id: 'maintenance-window',
      type: 'notify',
      roles: ['users', 'support-team'],
      action: 'notify',
      target: 'maintenance-page',
      message: 'System under maintenance - Deployment in progress',
      timeoutHours: 1,
      when: { status: 'deployment_approved' },
    },
    {
      id: 'production-deployment',
      type: 'agent_action',
      roles: ['deploy-system'],
      action: 'deploy',
      target: 'production-environment',
      message: 'Deploying to production environment',
      timeoutHours: 2,
      when: { status: 'maintenance_active' },
    },
    {
      id: 'post-deployment-validation',
      type: 'agent_action',
      roles: ['monitoring-system'],
      action: 'health-check',
      target: 'production-environment',
      message: 'Running post-deployment health checks and smoke tests',
      timeoutHours: 1,
      when: { status: 'deployed' },
    },
    {
      id: 'deployment-sign-off',
      type: 'approval',
      roles: ['deploy-lead', 'sre-lead'],
      action: 'verify',
      target: 'production-system',
      message: 'Verify deployment success and sign off',
      timeoutHours: 2,
      when: { status: 'post_checks_complete' },
    },
    {
      id: 'notify-deployment-complete',
      type: 'notify',
      roles: ['all-teams', 'stakeholder'],
      action: 'notify',
      target: 'slack',
      message: 'Production deployment completed successfully - {{release_version}}',
      timeoutHours: 24,
      when: { status: 'deployment_verified' },
    },
  ],
};

// Template mapping for easy access
export const roleTemplates = {
  'dev': devWorkflowTemplate,
  'qa': qaWorkflowTemplate,
  'product-owner': productOwnerWorkflowTemplate,
  'product-owner-enhanced': projectOwnerEnhancedWorkflowTemplate, // New enhanced version
  deploy: deployWorkflowTemplate,
  'template-policy': templatePolicyWorkflowTemplate,
  'template-rejection': templateRejectionWorkflowTemplate,
  'emergency-template': emergencyTemplateApprovalTemplate,
};

// Predefined project policies for common project types
export const webAppProjectPolicyEnhanced = {
  projectType: 'web-app-enhanced',
  version: 2,
  description: 'Enhanced web application development lifecycle with comprehensive user/device management',
  workflows: [
    {
      category: 'dev-workflow',
      templateName: 'dev',
      required: true,
      autoCreate: true,
      roles: ['developer', 'dev-lead', 'senior-dev'],
      triggers: ['pull-request-created', 'code-pushed'],
    },
    {
      category: 'qa-workflow', 
      templateName: 'qa',
      required: true,
      autoCreate: true,
      roles: ['qa-tester', 'qa-lead', 'qa-automation'],
      triggers: ['dev-deployment-complete', 'qa-requested'],
    },
    {
      category: 'product-owner-enhanced-workflow',
      templateName: 'product-owner-enhanced',
      required: true,
      autoCreate: true, // Auto-create the enhanced version
      roles: ['product-owner', 'stakeholder', 'release-manager'],
      triggers: ['version-created', 'release-candidate', 'version-test-required'],
      metadata: {
        priority: 'high',
        versionTrigger: true,
        inheritFromPolicy: true,
        managesUserRoles: true,
        managesDeviceTargets: true,
        connectsToWorkflows: ['dev-workflow', 'qa-workflow', 'deploy-workflow']
      }
    },
    {
      category: 'deploy-workflow',
      templateName: 'deploy',
      required: true,
      autoCreate: false,
      roles: ['deploy-lead', 'sre-lead', 'deploy-system'],
      triggers: ['release-approved', 'manual-deploy', 'po-enhanced-approved'],
    },
  ],
  globalSettings: {
    defaultApprovers: ['dev-lead', 'qa-lead', 'product-owner'],
    notificationChannels: ['slack', 'email', 'dashboard'],
    securityLevel: 'high', // Enhanced security for user/device management
    environment: 'production',
    enhancedFeatures: {
      userRoleManagement: true,
      deviceTargeting: true,
      crossWorkflowOrchestration: true,
      versionTestAutomation: true
    }
  },
};

export const microserviceProjectPolicyEnhanced = {
  projectType: 'microservice-enhanced',
  version: 2,
  description: 'Enhanced microservice development pipeline with user/device management and cross-service orchestration',
  workflows: [
    {
      category: 'dev-workflow',
      templateName: 'dev',
      required: true,
      autoCreate: true,
      roles: ['developer', 'dev-lead', 'architect'],
      triggers: ['pull-request-created', 'api-change'],
    },
    {
      category: 'qa-workflow',
      templateName: 'qa', 
      required: true,
      autoCreate: true,
      roles: ['qa-tester', 'qa-automation'],
      triggers: ['dev-deployment-complete', 'integration-testing'],
    },
    {
      category: 'product-owner-enhanced-workflow',
      templateName: 'product-owner-enhanced',
      required: true,
      autoCreate: true,
      roles: ['product-owner', 'service-owner', 'platform-lead'],
      triggers: ['version-created', 'service-release', 'integration-test-required'],
      metadata: {
        priority: 'high',
        versionTrigger: true,
        inheritFromPolicy: true,
        managesUserRoles: true,
        managesDeviceTargets: true,
        serviceOrchestration: true,
        connectsToWorkflows: ['dev-workflow', 'qa-workflow', 'deploy-workflow']
      }
    },
    {
      category: 'deploy-workflow',
      templateName: 'deploy',
      required: true,
      autoCreate: true,
      roles: ['deploy-lead', 'sre-lead', 'k8s-operator'],
      triggers: ['qa-approved', 'canary-deployment', 'po-enhanced-approved'],
    },
  ],
  globalSettings: {
    defaultApprovers: ['architect', 'sre-lead', 'product-owner'],
    notificationChannels: ['slack', 'pagerduty', 'monitoring-dashboard'],
    securityLevel: 'high',
    environment: 'production',
    enhancedFeatures: {
      userRoleManagement: true,
      deviceTargeting: true,
      crossWorkflowOrchestration: true,
      versionTestAutomation: true,
      serviceIntegration: true
    }
  },
};

// Export enhanced configurations
export { 
  ProjectOwnerWorkflowConfig, 
  defaultProjectOwnerConfig 
} from './project-owner-enhanced-workflow'; 