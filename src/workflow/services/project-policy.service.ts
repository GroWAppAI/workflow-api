import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProjectPolicy, ProjectPolicyDef, PolicyWorkflowTemplate } from '../entities/project-policy.entity';
import { WorkflowTemplate } from '../entities/workflow-template.entity';
import { WorkflowMapping } from '../entities/workflow-mapping.entity';
import { WorkflowService } from '../workflow.service';
import { 
  roleTemplates, 
  webAppProjectPolicyEnhanced,
  microserviceProjectPolicyEnhanced,
  ProjectOwnerWorkflowConfig,
  defaultProjectOwnerConfig
} from '../templates/project-role-templates';
import { ConfigService } from '@nestjs/config';
import { ErrorHandler, ErrorContext } from '../utils/error-handler.util';
import { AuthContextService } from '../../auth/auth-context.service';
import { StructuredLogger, LogContext } from '../../common/logging/logger.service';

export interface CreateProjectRequest {
  projectId: string;
  projectType: string;
  environment?: 'dev' | 'qa' | 'staging' | 'production';
  customRoles?: string[];
  customSettings?: Record<string, any>;
  autoCreateWorkflows?: boolean;
}

export interface ProjectWorkflowSetup {
  projectId: string;
  createdWorkflows: {
    category: string;
    workflowId: string;
    n8nWorkflowId: string;
    status: string;
  }[];
  skippedWorkflows: {
    category: string;
    reason: string;
  }[];
  policy: ProjectPolicyDef;
}

export interface EnhancedCreateProjectRequest extends CreateProjectRequest {
  enableEnhancedWorkflows?: boolean;
  productOwnerConfig?: Partial<ProjectOwnerWorkflowConfig>;
  versionTesting?: boolean;
}

@Injectable()
export class ProjectPolicyService {
  private readonly logger: StructuredLogger;
  private readonly n8nUrl: string;

  constructor(
    @InjectRepository(ProjectPolicy)
    private projectPolicyRepository: Repository<ProjectPolicy>,
    @InjectRepository(WorkflowTemplate)
    private workflowTemplateRepository: Repository<WorkflowTemplate>,
    @InjectRepository(WorkflowMapping)
    private workflowMappingRepository: Repository<WorkflowMapping>,
    private configService: ConfigService,
    private workflowService: WorkflowService,
    private readonly authContext: AuthContextService,
    structuredLogger: StructuredLogger,
  ) {
    this.logger = structuredLogger;
    this.logger.setContext('ProjectPolicyService');
    this.n8nUrl = process.env.N8N_URL || 'https://n8n.apps.getapp.sh';
  }

  /**
   * Initialize a new project with policy-based workflows
   */
  async initializeProject(request: CreateProjectRequest): Promise<ProjectWorkflowSetup> {
    this.logger.log('Initializing project', {
      method: 'initializeProject',
      projectId: request.projectId,
      projectType: request.projectType,
      userId: this.authContext.getCurrentUserId()
    });

    // Get or create project policy
    const policy = await this.getProjectPolicy(request.projectType);
    
    // Ensure role templates exist as WorkflowTemplates
    await this.ensureRoleTemplatesExist(request.projectType);

    const createdWorkflows: any[] = [];
    const skippedWorkflows: any[] = [];

    // Extract GetApp project data and token if available
    const getAppProjectData = (request as any).getAppProjectData;
    const getAppToken = (request as any).getAppToken;

    // Process each workflow defined in the policy
    for (const workflowDef of policy.policyDef.workflows) {
      try {
        if (request.autoCreateWorkflows !== false && workflowDef.autoCreate) {
          // Create the workflow automatically with enhanced GetApp integration
          const result = await this.createProjectWorkflow(
            request.projectId,
            request.projectType,
            workflowDef,
            policy.policyDef,
            getAppProjectData,
            getAppToken
          );
          
          createdWorkflows.push({
            category: workflowDef.category,
            workflowId: result.mappingId,
            n8nWorkflowId: result.n8nWorkflowId,
            status: 'created',
          });
        } else {
          // Skip auto-creation but record for manual creation later
          skippedWorkflows.push({
            category: workflowDef.category,
            reason: workflowDef.autoCreate ? 'Auto-creation disabled' : 'Manual creation required',
          });
        }
      } catch (error) {
        this.logger.error('Failed to create workflow', {
          method: 'initializeProject',
          category: workflowDef.category,
          projectId: request.projectId,
          userId: this.authContext.getCurrentUserId()
        }, error as any);
        skippedWorkflows.push({
          category: workflowDef.category,
          reason: `Creation failed: ${(error as any).message}`,
        });
      }
    }

    return {
      projectId: request.projectId,
      createdWorkflows,
      skippedWorkflows,
      policy: policy.policyDef,
    };
  }

  /**
   * Create a specific workflow for a project based on policy
   */
  async createProjectWorkflow(
    projectId: string,
    projectType: string,
    workflowDef: PolicyWorkflowTemplate,
    policyDef: ProjectPolicyDef,
    getAppProjectData?: any,
    getAppToken?: string
  ): Promise<{ mappingId: string; n8nWorkflowId: string }> {
    // Get the template for this workflow type
    const template = await this.getWorkflowTemplate(projectType, workflowDef.category);
    
    // Prepare enhanced metadata with project tags
    const enhancedMetadata = {
      ...workflowDef.metadata,
      policyVersion: policyDef.version,
      triggers: workflowDef.triggers,
      required: workflowDef.required,
      globalSettings: policyDef.globalSettings,
      // Add project metadata as tags
      projectTags: this.generateProjectTags(getAppProjectData, projectType, workflowDef.category),
      getAppIntegration: getAppProjectData ? {
        originalProjectId: getAppProjectData.originalId,
        projectName: getAppProjectData.name,
        projectDescription: getAppProjectData.description,
        memberCount: getAppProjectData.members?.length || 0
      } : null
    };

    // Get GetApp project users for role-based user nodes
    let getAppUsers = [];
    if (getAppProjectData && getAppToken) {
      try {
        // In a real implementation, we would fetch more detailed user info
        // For now, we'll use the basic member data from the project
        getAppUsers = await this.mapGetAppUsersToWorkflowNodes(
          getAppProjectData.members || [], 
          workflowDef.roles,
          workflowDef.category
        );
      } catch (error) {
        this.logger.warn('Failed to fetch GetApp users for workflow nodes', {
          method: 'createProjectWorkflow',
          projectId,
          error: (error as any).message
        });
      }
    }

    // Create the workflow using existing service
    const createRequest = {
      projectId,
      projectType,
      category: workflowDef.category,
      roles: workflowDef.roles,
      metadata: enhancedMetadata,
      // Add GetApp users as additional context
      getAppUsers
    };

    const result = await this.workflowService.createWorkflow(createRequest);
    
    return {
      mappingId: result.mapping.id,
      n8nWorkflowId: result.n8nWorkflowId,
    };
  }

  /**
   * Get project policy (create default if not exists)
   */
  async getProjectPolicy(projectType: string): Promise<ProjectPolicy> {
    let policy = await this.projectPolicyRepository.findOne({
      where: { projectType, active: true },
      order: { version: 'DESC' },
    });

    if (!policy) {
      // Create default policy based on project type
      const defaultPolicyDef = this.getDefaultPolicyForProjectType(projectType);
      
      policy = await this.projectPolicyRepository.save({
        name: `${projectType}-default-policy`,
        projectType,
        version: 1,
        active: true,
        policyDef: defaultPolicyDef,
        createdBy: this.authContext.getCurrentUserId(),
      });

      this.logger.log('Created default policy', {
        method: 'getProjectPolicy',
        projectType,
        userId: this.authContext.getCurrentUserId()
      });
    }

    return policy;
  }

  /**
   * Ensure all role-based templates exist in database
   */
  private async ensureRoleTemplatesExist(projectType: string): Promise<void> {
    for (const [roleName, templateDef] of Object.entries(roleTemplates)) {
      const category = `${roleName}-workflow`;
      
      const existingTemplate = await this.workflowTemplateRepository.findOne({
        where: { projectType, category, active: true },
      });

      if (!existingTemplate) {
        try {
          const templateData = {
            name: `${projectType}-${category}`,
            projectType,
            category,
            version: 1,
            active: true,
            templateDef,
            createdBy: this.authContext.getCurrentUserId(),
          };
          
          this.logger.debug('Creating template', {
            method: 'ensureRoleTemplatesExist',
            projectType,
            category,
            userId: this.authContext.getCurrentUserId()
          }, templateData);
          
          const savedTemplate = await this.workflowTemplateRepository.save(templateData);
          
          this.logger.log('Template created successfully', {
            method: 'ensureRoleTemplatesExist',
            projectType,
            category,
            templateId: savedTemplate.id,
            userId: this.authContext.getCurrentUserId()
          });
        } catch (error) {
          this.logger.error('Failed to create template', {
            method: 'ensureRoleTemplatesExist',
            projectType,
            category,
            userId: this.authContext.getCurrentUserId()
          }, error as any);
          this.logger.debug('Template creation failed - debug data', {
          method: 'ensureRoleTemplatesExist',
          projectType,
          category,
          userId: this.authContext.getCurrentUserId()
        }, {
            name: `${projectType}-${category}`,
            projectType,
            category,
            version: 1,
            active: true,
            templateDefType: typeof templateDef,
            templateDefKeys: templateDef ? Object.keys(templateDef) : 'undefined',
            createdBy: this.authContext.getCurrentUserId(),
          });
        }
      }
    }
  }

  /**
   * Get workflow template for project type and category
   */
  private async getWorkflowTemplate(projectType: string, category: string): Promise<WorkflowTemplate> {
    const template = await this.workflowTemplateRepository.findOne({
      where: { projectType, category, active: true },
      order: { version: 'DESC' },
    });

    if (!template) {
      throw new NotFoundException(`Template not found: ${projectType}-${category}`);
    }

    return template;
  }

  /**
   * Get default policy definition for project type
   */
  private getDefaultPolicyForProjectType(projectType: string): ProjectPolicyDef {
    switch (projectType.toLowerCase()) {
      case 'web-app':
      case 'webapp':
        // Create a basic web-app policy
        return {
          projectType: 'web-app',
          version: 1,
          description: 'Standard web application development lifecycle',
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
              category: 'product-owner-workflow',
              templateName: 'product-owner',
              required: true,
              autoCreate: false,
              roles: ['product-owner', 'stakeholder'],
              triggers: ['feature-complete', 'release-candidate'],
            },
            {
              category: 'deploy-workflow',
              templateName: 'deploy',
              required: true,
              autoCreate: false,
              roles: ['deploy-lead', 'sre-lead', 'deploy-system'],
              triggers: ['release-approved', 'manual-deploy'],
            },
          ],
          globalSettings: {
            defaultApprovers: ['dev-lead', 'qa-lead'],
            notificationChannels: ['slack', 'email'],
            securityLevel: 'medium',
            environment: 'production',
          },
        };
      
      case 'web-app-enhanced':
      case 'webapp-enhanced':
        return webAppProjectPolicyEnhanced as ProjectPolicyDef;
      
      case 'microservice':
      case 'api':
        // Create a basic microservice policy
        return {
          projectType: 'microservice',
          version: 1,
          description: 'Microservice development and deployment pipeline',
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
              category: 'deploy-workflow',
              templateName: 'deploy',
              required: true,
              autoCreate: true,
              roles: ['deploy-lead', 'sre-lead', 'k8s-operator'],
              triggers: ['qa-approved', 'canary-deployment'],
            },
          ],
          globalSettings: {
            defaultApprovers: ['architect', 'sre-lead'],
            notificationChannels: ['slack', 'pagerduty'],
            securityLevel: 'high',
            environment: 'production',
          },
        };
        
      case 'microservice-enhanced':
      case 'api-enhanced':
        return microserviceProjectPolicyEnhanced as ProjectPolicyDef;
        
      case 'software-development':
      case 'software-dev':
        // Create a software development policy
        return {
          projectType: 'software-development',
          version: 1,
          description: 'Software development lifecycle with comprehensive workflow management',
          workflows: [
            {
              category: 'dev-workflow',
              templateName: 'dev',
              required: true,
              autoCreate: true,
              roles: ['developer', 'senior-developer', 'tech-lead'],
              triggers: ['pull-request-created', 'code-pushed', 'feature-branch'],
            },
            {
              category: 'qa-workflow',
              templateName: 'qa',
              required: true,
              autoCreate: true,
              roles: ['qa-tester', 'qa-lead', 'test-automation'],
              triggers: ['dev-deployment-complete', 'qa-requested'],
            },
            {
              category: 'code-review-workflow',
              templateName: 'code-review',
              required: true,
              autoCreate: true,
              roles: ['senior-developer', 'tech-lead', 'architect'],
              triggers: ['pull-request-created', 'code-review-requested'],
            },
            {
              category: 'deploy-workflow',
              templateName: 'deploy',
              required: true,
              autoCreate: false,
              roles: ['deploy-lead', 'devops-engineer', 'sre-lead'],
              triggers: ['qa-approved', 'release-candidate'],
            },
          ],
          globalSettings: {
            defaultApprovers: ['tech-lead', 'qa-lead'],
            notificationChannels: ['slack', 'email', 'github'],
            securityLevel: 'medium',
            environment: 'production',
          },
        };
        
      default:
        // Generic default policy
        return {
          projectType,
          version: 1,
          description: `Default policy for ${projectType} projects`,
          workflows: [
            {
              category: 'dev-workflow',
              templateName: 'dev',
              required: true,
              autoCreate: true,
              roles: ['developer', 'dev-lead'],
              triggers: ['code-change', 'pull-request'],
            },
            {
              category: 'qa-workflow',
              templateName: 'qa',
              required: false,
              autoCreate: false,
              roles: ['qa-tester', 'qa-lead'],
              triggers: ['dev-complete', 'qa-request'],
            },
          ],
          globalSettings: {
            defaultApprovers: ['lead'],
            notificationChannels: ['email', 'slack'],
            securityLevel: 'medium',
            environment: 'production',
          },
        };
    }
  }

  /**
   * Initialize enhanced project with product owner workflow configuration
   */
  async initializeEnhancedProject(request: EnhancedCreateProjectRequest): Promise<ProjectWorkflowSetup & { enhancedConfig?: ProjectOwnerWorkflowConfig }> {
    this.logger.log('Initializing enhanced project', {
      method: 'initializeEnhancedProject',
      projectId: request.projectId,
      projectType: request.projectType,
      enableEnhanced: request.enableEnhancedWorkflows,
      userId: this.authContext.getCurrentUserId()
    });

    // If enhanced workflows are enabled, modify project type to use enhanced policies
    if (request.enableEnhancedWorkflows) {
      if (request.projectType === 'web-app') {
        request.projectType = 'web-app-enhanced';
      } else if (request.projectType === 'microservice') {
        request.projectType = 'microservice-enhanced';
      }
    }

    // Initialize the project with the (possibly modified) project type
    const result = await this.initializeProject(request);

    // If this is an enhanced project, configure the product owner workflow
    if (request.enableEnhancedWorkflows) {
      const enhancedConfig = await this.configureProductOwnerWorkflow(
        request.projectId,
        request.projectType,
        request.productOwnerConfig || {}
      );

      return {
        ...result,
        enhancedConfig
      };
    }

    return result;
  }

  /**
   * Configure product owner enhanced workflow
   */
  private async configureProductOwnerWorkflow(
    projectId: string,
    projectType: string,
    customConfig: Partial<ProjectOwnerWorkflowConfig>
  ): Promise<ProjectOwnerWorkflowConfig> {
    this.logger.log('Configuring enhanced product owner workflow', {
      method: 'configureProductOwnerWorkflow',
      projectId,
      projectType
    });

         // Merge default config with custom config
     const config: ProjectOwnerWorkflowConfig = {
       ...defaultProjectOwnerConfig,
       ...customConfig,
       version: customConfig.version || '1.0.0',
       projectType,
       // Merge arrays properly
       users: customConfig.users || [],
       roles: [...(defaultProjectOwnerConfig.roles || []), ...(customConfig.roles || [])],
       deviceTargets: [...(defaultProjectOwnerConfig.deviceTargets || []), ...(customConfig.deviceTargets || [])],
       workflowConnections: customConfig.workflowConnections || [
         {
           targetWorkflowCategory: 'dev-workflow',
           triggerCondition: 'version_approved',
           dataMapping: { version: 'version', projectId: 'projectId' },
           priority: 'high'
         },
         {
           targetWorkflowCategory: 'qa-workflow',
           triggerCondition: 'dev_complete',
           dataMapping: { version: 'version', testScope: 'enhanced' },
           priority: 'high'
         },
         {
           targetWorkflowCategory: 'deploy-workflow',
           triggerCondition: 'qa_approved',
           dataMapping: { version: 'version', deploymentScope: 'full' },
           priority: 'critical'
         }
       ],
       testConfiguration: {
         enabledTestTypes: customConfig.testConfiguration?.enabledTestTypes || defaultProjectOwnerConfig.testConfiguration?.enabledTestTypes || [],
         deviceCoverage: customConfig.testConfiguration?.deviceCoverage || defaultProjectOwnerConfig.testConfiguration?.deviceCoverage || 90,
         minSuccessRate: customConfig.testConfiguration?.minSuccessRate || defaultProjectOwnerConfig.testConfiguration?.minSuccessRate || 95,
         maxExecutionTime: customConfig.testConfiguration?.maxExecutionTime || defaultProjectOwnerConfig.testConfiguration?.maxExecutionTime || 8
       },
       notificationSettings: {
         channels: customConfig.notificationSettings?.channels || defaultProjectOwnerConfig.notificationSettings?.channels || ['slack', 'email'],
         recipients: customConfig.notificationSettings?.recipients || defaultProjectOwnerConfig.notificationSettings?.recipients || ['product-owner'],
         includeDetailedReports: customConfig.notificationSettings?.includeDetailedReports ?? defaultProjectOwnerConfig.notificationSettings?.includeDetailedReports ?? true
       }
     };

    // Store the configuration in the project metadata
    await this.storeProjectOwnerConfig(projectId, config);

    return config;
  }

  /**
   * Store product owner configuration
   */
  private async storeProjectOwnerConfig(projectId: string, config: ProjectOwnerWorkflowConfig): Promise<void> {
    // Find the product owner enhanced workflow mapping
    const mapping = await this.workflowMappingRepository.findOne({
      where: { 
        projectId, 
        category: 'product-owner-enhanced-workflow' 
      }
    });

    if (mapping) {
      // Update the mapping metadata with the configuration
      mapping.metadata = {
        ...mapping.metadata,
        productOwnerConfig: config,
        configuredAt: new Date().toISOString(),
        configuredBy: this.authContext.getCurrentUserId()
      };

      await this.workflowMappingRepository.save(mapping);
    }
  }

  /**
   * Trigger version test workflow
   */
  async triggerVersionTest(
    projectId: string, 
    version: string, 
    triggerData?: Record<string, any>
  ): Promise<any> {
    this.logger.log('Triggering version test workflow', {
      method: 'triggerVersionTest',
      projectId,
      version
    });

    // Find the enhanced product owner workflow
    const mapping = await this.workflowMappingRepository.findOne({
      where: { 
        projectId, 
        category: 'product-owner-enhanced-workflow' 
      }
    });

    if (!mapping) {
      throw new NotFoundException(`Enhanced product owner workflow not found for project ${projectId}`);
    }

    // Get the stored configuration
    const config = mapping.metadata?.productOwnerConfig as ProjectOwnerWorkflowConfig;
    if (!config) {
      throw new BadRequestException(`Product owner configuration not found for project ${projectId}`);
    }

    // Prepare workflow execution data
    const executionData = {
      version,
      project_name: projectId,
      project_type: config.projectType,
      user_count: config.users.length,
      role_count: config.roles.length,
      device_count: config.deviceTargets.length,
      connection_count: config.workflowConnections.length,
      test_count: config.testConfiguration.enabledTestTypes.length,
      ...triggerData
    };

         // Execute the workflow
     const result = await this.workflowService.runWorkflow({
       workflowInstanceId: mapping.id,
       inputs: executionData
     });

    this.logger.log(`Version test workflow triggered for ${projectId} v${version}`, {
      executionId: result.id,
      status: result.status
    });

    return result;
  }

  /**
   * Get product owner workflow configuration
   */
  async getProductOwnerConfig(projectId: string): Promise<ProjectOwnerWorkflowConfig | null> {
        const mapping = await this.workflowMappingRepository.findOne({
      where: {
        projectId,
        category: 'product-owner-enhanced-workflow'
      }
    });

    return mapping?.metadata?.productOwnerConfig || null;
  }

  /**
   * Update product owner workflow configuration
   */
  async updateProductOwnerConfig(
    projectId: string, 
    config: Partial<ProjectOwnerWorkflowConfig>
  ): Promise<ProjectOwnerWorkflowConfig> {
    const existingConfig = await this.getProductOwnerConfig(projectId);
    if (!existingConfig) {
      throw new NotFoundException(`Product owner configuration not found for project ${projectId}`);
    }

    const updatedConfig: ProjectOwnerWorkflowConfig = {
      ...existingConfig,
      ...config,
      // Handle array merging
      users: config.users || existingConfig.users,
      roles: config.roles || existingConfig.roles,
      deviceTargets: config.deviceTargets || existingConfig.deviceTargets,
      workflowConnections: config.workflowConnections || existingConfig.workflowConnections
    };

    await this.storeProjectOwnerConfig(projectId, updatedConfig);
    
    this.logger.log('Updated product owner configuration', {
      method: 'updateProductOwnerConfig',
      projectId,
      userId: this.authContext.getCurrentUserId()
    });

    return updatedConfig;
  }

  /**
   * Get role templates for admin to use in policy creation
   */
  async getRoleTemplates(): Promise<any> {
    return {
      dev: roleTemplates.dev,
      qa: roleTemplates.qa,
      'product-owner': roleTemplates['product-owner'],
      deploy: roleTemplates.deploy
    };
  }

  /**
   * Get project workflow statistics
   */
  async getProjectStats(projectId: string): Promise<any> {
    const workflows = await this.getProjectWorkflows(projectId);
    
    const stats = {
      totalWorkflows: workflows.length,
      byCategory: {} as Record<string, number>,
      byStatus: {} as Record<string, number>,
      lastActivity: null as string | null,
    };

    workflows.forEach((workflow) => {
      // Count by category
      stats.byCategory[workflow.category] = (stats.byCategory[workflow.category] || 0) + 1;
      
      // Count by status  
      stats.byStatus[workflow.status] = (stats.byStatus[workflow.status] || 0) + 1;
      
      // Track latest activity
      if (workflow.lastExecutionAt && (!stats.lastActivity || workflow.lastExecutionAt > stats.lastActivity)) {
        stats.lastActivity = workflow.lastExecutionAt;
      }
    });

    return stats;
  }

  /**
   * Create or update project policy
   */
  async createOrUpdatePolicy(
    projectType: string,
    policyDef: ProjectPolicyDef,
          createdBy: string = this.authContext.getCurrentUserId(),
  ): Promise<ProjectPolicy> {
    // Increment version if policy exists
    const existingPolicy = await this.projectPolicyRepository.findOne({
      where: { projectType, active: true },
      order: { version: 'DESC' },
    });

    const version = existingPolicy ? existingPolicy.version + 1 : 1;

    // Deactivate existing policy
    if (existingPolicy) {
      existingPolicy.active = false;
      await this.projectPolicyRepository.save(existingPolicy);
    }

    return this.projectPolicyRepository.save({
      name: `${projectType}-policy-v${version}`,
      projectType,
      version,
      active: true,
      policyDef: { ...policyDef, version },
      createdBy: this.authContext.getCurrentUserId(),
    });
  }

  // =====================================
  // POLICY CRUD OPERATIONS
  // =====================================

  /**
   * List all project policies
   */
  async listPolicies(): Promise<any[]> {
    try {
      const policies = await this.projectPolicyRepository.find({
        order: { createdAt: 'DESC' }
      });
      
      return policies.map(policy => policy.toDTO());
    } catch (error) {
      this.logger.error(`Error listing policies: ${(error as any).message}`);
      throw new BadRequestException('Failed to list policies');
    }
  }

  /**
   * Get policy by ID
   */
  async getPolicyById(id: string): Promise<any> {
    try {
      const policy = await this.projectPolicyRepository.findOne({ where: { id } });
      
      if (!policy) {
        throw new NotFoundException(`Policy with ID ${id} not found`);
      }
      
      return policy.toDTO();
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error getting policy ${id}: ${(error as any).message}`);
      throw new BadRequestException('Failed to get policy');
    }
  }

  /**
   * Create a new project policy
   */
  async createPolicy(policyData: any): Promise<any> {
    try {
      // Validate required fields
      if (!policyData.name || !policyData.projectType || !policyData.workflows) {
        throw new BadRequestException('Missing required fields: name, projectType, workflows');
      }

      // Check if policy with same name and projectType already exists
      const existingPolicy = await this.projectPolicyRepository.findOne({
        where: { 
          name: policyData.name,
          projectType: policyData.projectType 
        }
      });

      if (existingPolicy) {
        throw new BadRequestException(`Policy '${policyData.name}' for project type '${policyData.projectType}' already exists`);
      }

      // Create policy definition
      const policyDefinition: ProjectPolicyDef = {
        description: policyData.description || '',
        projectType: policyData.projectType,
        version: policyData.version || 1,
        workflows: policyData.workflows,
        globalSettings: policyData.globalSettings || {}
      };

      // Create and save the policy
      const policy = this.projectPolicyRepository.create({
        name: policyData.name,
        projectType: policyData.projectType,
        version: policyData.version || 1,
        active: true,
        policyDef: policyDefinition,
        createdBy: this.authContext.getCurrentUserId()
      });

      const savedPolicy = await this.projectPolicyRepository.save(policy);
      
      this.logger.log(`Created new policy: ${savedPolicy.name} (${savedPolicy.id})`);
      
      return savedPolicy.toDTO();
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error creating policy: ${(error as any).message}`);
      throw new BadRequestException('Failed to create policy');
    }
  }

  /**
   * Update an existing policy
   */
  async updatePolicy(id: string, policyData: any): Promise<any> {
    try {
      const policy = await this.projectPolicyRepository.findOne({ where: { id } });
      
      if (!policy) {
        throw new NotFoundException(`Policy with ID ${id} not found`);
      }

      // Update fields if provided
      if (policyData.name) {
        policy.name = policyData.name;
      }

      if (policyData.description !== undefined) {
        policy.policyDef.description = policyData.description;
      }

      if (policyData.workflows) {
        policy.policyDef.workflows = policyData.workflows;
      }

      if (policyData.version) {
        policy.version = policyData.version;
        policy.policyDef.version = policyData.version;
      }

      if (policyData.globalSettings) {
        policy.policyDef.globalSettings = policyData.globalSettings;
      }

      if (policyData.active !== undefined) {
        policy.active = policyData.active;
      }

      // Save updated policy
      const updatedPolicy = await this.projectPolicyRepository.save(policy);
      
      this.logger.log(`Updated policy: ${updatedPolicy.name} (${updatedPolicy.id})`);
      
      return updatedPolicy.toDTO();
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error updating policy ${id}: ${(error as any).message}`);
      throw new BadRequestException('Failed to update policy');
    }
  }

  /**
   * Delete a policy
   */
  async deletePolicy(id: string): Promise<any> {
    try {
      const policy = await this.projectPolicyRepository.findOne({ where: { id } });
      
      if (!policy) {
        throw new NotFoundException(`Policy with ID ${id} not found`);
      }

      // Check if policy is being used by any projects
      const workflowsUsingPolicy = await this.workflowMappingRepository.count({
        where: { 
          // Check by matching project patterns that might use this policy
          projectId: `%${policy.projectType}%` as any
        }
      });

      // Soft delete by marking as inactive instead of hard delete if in use
      if (workflowsUsingPolicy > 0) {
        policy.active = false;
        const updatedPolicy = await this.projectPolicyRepository.save(policy);
        
        this.logger.log(`Deactivated policy (in use): ${policy.name} (${id})`);
        
        return {
          message: `Policy '${policy.name}' has been deactivated (was in use by ${workflowsUsingPolicy} workflows)`,
          policy: updatedPolicy.toDTO()
        };
      } else {
        // Hard delete if not in use
        await this.projectPolicyRepository.remove(policy);
        
        this.logger.log(`Deleted policy: ${policy.name} (${id})`);
        
        return {
          message: `Policy '${policy.name}' has been deleted successfully`,
          deletedId: id
        };
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error deleting policy ${id}: ${(error as any).message}`);
      throw new BadRequestException('Failed to delete policy');
    }
  }

  // =====================================
  // NEW PROJECT-OWNER FLOW METHODS
  // =====================================

  /**
   * Create project with automatic workflow generation from policies
   */
  async createProjectWithWorkflows(request: any): Promise<any> {
    try {
      // 1. Find policy for project type
      const policy = await this.projectPolicyRepository.findOne({
        where: { 
          projectType: request.projectType,
          active: true 
        },
        order: { version: 'DESC' }
      });

      if (!policy) {
        throw new NotFoundException(`No active policy found for project type: ${request.projectType}`);
      }

      // 2. Create project record (you might want to create a Projects entity)
      const project = {
        projectId: request.projectId,
        projectName: request.projectName,
        projectType: request.projectType,
        environment: request.environment,
        description: request.description,
        teamMembers: request.teamMembers,
        customSettings: request.customSettings,
        status: 'active',
        createdAt: new Date(),
        appliedPolicyId: policy.id
      };

      // 3. Auto-create workflows based on policy
      const workflowsCreated = [];
      
      for (const workflowDef of policy.policyDef.workflows) {
        if (workflowDef.autoCreate) {
          try {
            const workflow = await this.createWorkflowFromPolicy(
              request.projectId,
              workflowDef,
              policy,
              request
            );
            
            workflowsCreated.push({
              category: workflowDef.category,
              n8nWorkflowId: workflow.n8nWorkflowId,
              status: 'created',
              autoCreated: true
            });
          } catch (error) {
            this.logger.warn(`Failed to auto-create workflow ${workflowDef.category}: ${(error as any).message}`);
            workflowsCreated.push({
              category: workflowDef.category,
              error: (error as any).message,
              status: 'failed',
              autoCreated: true
            });
          }
        }
      }

      this.logger.log(`Project created: ${request.projectId} with ${workflowsCreated.length} workflows`);

      return {
        project,
        workflowsCreated,
        policiesApplied: {
          policyId: policy.id,
          policyName: policy.name,
          version: policy.version
        }
      };
    } catch (error) {
      this.logger.error('Error creating project with workflows:', error as any);
      throw new BadRequestException(`Failed to create project: ${(error as any).message}`);
    }
  }

  /**
   * Create workflow from policy definition
   */
  private async createWorkflowFromPolicy(
    projectId: string,
    workflowDef: any,
    policy: any,
    projectRequest: any
  ): Promise<any> {
    // Get the template for this workflow type
    const templateDef = (roleTemplates as any)[workflowDef.templateName];
    if (!templateDef) {
      throw new Error(`Template not found: ${workflowDef.templateName}`);
    }

    // Customize template based on project settings
    const customizedTemplate = {
      ...templateDef,
      description: `${templateDef.description} - Project: ${projectRequest.projectName}`,
      stages: templateDef.stages.map((stage: any) => ({
        ...stage,
        // Add project-specific customizations
        metadata: {
          ...stage.metadata,
          projectId,
          projectName: projectRequest.projectName,
          environment: projectRequest.environment
        }
      }))
    };

    // Create workflow template record
    const template = await this.workflowTemplateRepository.save({
      projectType: policy.projectType,
      category: workflowDef.category,
      templateDef: customizedTemplate,
      version: 1,
      active: true,
      createdBy: `auto-policy-${policy.id}`,
      createdAt: new Date(),
      metadata: {
        generatedFromPolicy: policy.id,
        policyVersion: policy.version,
        autoCreated: true
      }
    });

    // Create the actual workflow
    const createRequest = {
      projectId,
      projectType: policy.projectType,
      category: workflowDef.category,
      roles: workflowDef.roles || ['dev'],
      metadata: {
        autoCreated: true,
        policyId: policy.id,
        workflowDef,
        templateId: template.id
      }
    };

    return await this.workflowService.createWorkflow(createRequest);
  }

  /**
   * Get project details with workflows
   */
  async getProjectDetails(projectId: string): Promise<any> {
    const workflows = await this.workflowMappingRepository.find({
      where: { projectId },
      relations: ['template']
    });

    return {
      projectId,
      workflows: workflows.map(w => w.toDTO()),
      summary: {
        totalWorkflows: workflows.length,
        activeWorkflows: workflows.filter(w => w.status === 'active').length,
        autoCreatedWorkflows: workflows.filter(w => w.metadata?.autoCreated).length
      }
    };
  }

  /**
   * Get project workflows
   */
  async getProjectWorkflows(projectId: string): Promise<any[]> {
    const workflows = await this.workflowMappingRepository.find({
      where: { projectId },
      relations: ['template']
    });

    return workflows.map(w => ({
      ...w.toDTO(),
      n8nUrl: `${this.n8nUrl}/workflow/${w.n8nWorkflowId}`,
      isAutoCreated: w.metadata?.autoCreated || false
    }));
  }

  /**
   * Create manual workflow for project
   */
  async createManualWorkflow(
    projectId: string, 
    workflowCategory: string, 
    customizations?: Record<string, any>
  ): Promise<any> {
    // Find the appropriate template for this category
    const templateName = this.getTemplateNameForCategory(workflowCategory);
    const templateDef = (roleTemplates as any)[templateName];
    
    if (!templateDef) {
      throw new NotFoundException(`No template found for category: ${workflowCategory}`);
    }

    // Create customized template
    const customizedTemplate = {
      ...templateDef,
      ...customizations,
      description: `${templateDef.description} - Manual creation for project: ${projectId}`
    };

    // Create template record
    const template = await this.workflowTemplateRepository.save({
      projectType: 'manual',
      category: workflowCategory,
      templateDef: customizedTemplate,
      version: 1,
      active: true,
      createdBy: 'manual-creation',
      createdAt: new Date(),
      metadata: {
        manualCreation: true,
        customizations
      }
    });

    // Create workflow
    return await this.workflowService.createWorkflow({
      projectId,
      projectType: 'manual',
      category: workflowCategory,
      roles: ['dev'],
      metadata: {
        manualCreation: true,
        customizations,
        templateId: template.id
      }
    });
  }

  /**
   * Update project settings
   */
  async updateProject(projectId: string, updateData: any): Promise<any> {
    // This would update a Projects table if we had one
    // For now, just return success
    return {
      projectId,
      updated: true,
      changes: Object.keys(updateData)
    };
  }

  /**
   * Get project status overview
   */
  async getProjectStatus(projectId: string): Promise<any> {
    const workflows = await this.workflowMappingRepository.find({
      where: { projectId }
    });

    const statusCounts = workflows.reduce((acc, workflow) => {
      acc[workflow.status] = (acc[workflow.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      projectId,
      totalWorkflows: workflows.length,
      statusBreakdown: statusCounts,
      lastActivity: workflows.length > 0 ? 
        Math.max(...workflows.map(w => w.updatedAt.getTime())) : null,
      healthScore: this.calculateProjectHealthScore(workflows)
    };
  }

  /**
   * List projects by owner
   */
  async listProjectsByOwner(userId: string, status?: string): Promise<any[]> {
    // Get unique project IDs from workflow mappings
    const query = this.workflowMappingRepository
      .createQueryBuilder('mapping')
      .select('DISTINCT mapping.projectId', 'projectId')
      .addSelect('MIN(mapping.createdAt)', 'createdAt')
      .addSelect('COUNT(mapping.id)', 'workflowCount');

    if (status) {
      query.where('mapping.status = :status', { status });
    }

    const projects = await query
      .groupBy('mapping.projectId')
      .orderBy('MIN(mapping.createdAt)', 'DESC')
      .getRawMany();

    return projects.map(p => ({
      projectId: p.projectId,
      createdAt: p.createdAt,
      workflowCount: parseInt(p.workflowCount),
      status: 'active' // Default status
    }));
  }

  /**
   * Get available project types
   */
  async getAvailableProjectTypes(): Promise<any[]> {
    const policies = await this.projectPolicyRepository.find({
      where: { active: true },
      order: { projectType: 'ASC', version: 'DESC' }
    });

    // Group by project type and get latest version
    const projectTypes = new Map();
    
    policies.forEach(policy => {
      if (!projectTypes.has(policy.projectType) || 
          policy.version > projectTypes.get(policy.projectType).version) {
        projectTypes.set(policy.projectType, policy);
      }
    });

    return Array.from(projectTypes.values()).map(policy => ({
      projectType: policy.projectType,
      name: policy.name,
      description: policy.policyDef?.description,
      version: policy.version,
      workflowCount: policy.policyDef?.workflows?.length || 0,
      autoCreateCount: policy.policyDef?.workflows?.filter((w: any) => w.autoCreate)?.length || 0
    }));
  }

  /**
   * Preview project workflows
   */
  async previewProjectWorkflows(projectType: string): Promise<any> {
    const policy = await this.projectPolicyRepository.findOne({
      where: { 
        projectType, 
        active: true 
      },
      order: { version: 'DESC' }
    });

    if (!policy) {
      throw new NotFoundException(`No policy found for project type: ${projectType}`);
    }

    return {
      projectType,
      policyName: policy.name,
      policyVersion: policy.version,
      workflows: policy.policyDef.workflows.map(workflowDef => ({
        category: workflowDef.category,
        templateName: workflowDef.templateName,
        required: workflowDef.required,
        autoCreate: workflowDef.autoCreate,
        roles: workflowDef.roles,
        description: (roleTemplates as any)[workflowDef.templateName]?.description || 'No description available'
      }))
    };
  }

  /**
   * Preview template before policy creation
   */
  async previewTemplate(previewData: any): Promise<any> {
    const template = (roleTemplates as any)[previewData.templateName];
    
    if (!template) {
      throw new NotFoundException(`Template not found: ${previewData.templateName}`);
    }

    return {
      templateName: previewData.templateName,
      projectType: previewData.projectType,
      template: {
        ...template,
        ...previewData.customizations
      },
      estimatedN8nNodes: template.stages?.length * 3 || 0, // Rough estimation
      complexity: template.stages?.length > 5 ? 'high' : template.stages?.length > 2 ? 'medium' : 'low'
    };
  }

  /**
   * Get organization statistics
   */
  async getOrganizationStats(): Promise<any> {
    const [totalPolicies, totalProjects, totalWorkflows] = await Promise.all([
      this.projectPolicyRepository.count({ where: { active: true } }),
      this.workflowMappingRepository
        .createQueryBuilder('mapping')
        .select('COUNT(DISTINCT mapping.projectId)', 'count')
        .getRawOne()
        .then(result => parseInt(result.count)),
      this.workflowMappingRepository.count()
    ]);

    const recentActivity = await this.workflowMappingRepository.find({
      order: { createdAt: 'DESC' },
      take: 10,
      select: ['projectId', 'category', 'createdAt', 'status']
    });

    return {
      summary: {
        totalPolicies,
        totalProjects,
        totalWorkflows,
        avgWorkflowsPerProject: totalProjects > 0 ? Math.round(totalWorkflows / totalProjects) : 0
      },
      recentActivity: recentActivity.map(activity => ({
        projectId: activity.projectId,
        category: activity.category,
        createdAt: activity.createdAt,
        status: activity.status
      }))
    };
  }

  // =====================================
  // HELPER METHODS
  // =====================================

  private getTemplateNameForCategory(category: string): string {
    const mapping = {
      'dev-workflow': 'dev',
      'qa-workflow': 'qa',
      'product-owner-workflow': 'product-owner',
      'product-owner-enhanced-workflow': 'product-owner-enhanced',
      'deploy-workflow': 'deploy'
    } as Record<string, string>;
    
    return mapping[category] || 'dev';
  }

  /**
   * Generate project tags from GetApp project metadata
   */
  private generateProjectTags(getAppProjectData: any, projectType: string, workflowCategory: string): string[] {
    const tags = [
      `project-type:${projectType}`,
      `workflow:${workflowCategory}`,
      'source:getapp-api'
    ];

    if (getAppProjectData) {
      // Add project-specific tags
      tags.push(`project-id:${getAppProjectData.originalId}`);
      
      if (getAppProjectData.name) {
        // Add normalized project name as tag
        const normalizedName = getAppProjectData.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
        tags.push(`project:${normalizedName}`);
      }

      // Add member count tag
      const memberCount = getAppProjectData.members?.length || 0;
      tags.push(`members:${memberCount}`);

      // Add technology tags based on project name/description
      const content = (getAppProjectData.name + ' ' + (getAppProjectData.description || '')).toLowerCase();
      if (content.includes('ui') || content.includes('frontend')) tags.push('tech:frontend');
      if (content.includes('api') || content.includes('service')) tags.push('tech:backend');
      if (content.includes('microservice')) tags.push('arch:microservice');
      if (content.includes('delivery')) tags.push('domain:delivery');
      if (content.includes('device')) tags.push('domain:device');
      if (content.includes('upload')) tags.push('domain:upload');
      if (content.includes('deploy')) tags.push('domain:deployment');
    }

    return tags;
  }

  /**
   * Map GetApp project members to workflow user nodes based on roles
   */
  private async mapGetAppUsersToWorkflowNodes(
    getAppMembers: any[], 
    workflowRoles: string[], 
    workflowCategory: string
  ): Promise<any[]> {
    const userNodes = [];

    for (const member of getAppMembers) {
      // Map GetApp member roles to workflow roles
      const mappedRoles = this.mapGetAppRoleToWorkflowRoles(member.role, workflowRoles, workflowCategory);
      
      if (mappedRoles.length > 0) {
        userNodes.push({
          id: `user-${member.id}`,
          name: `${member.firstName || ''} ${member.lastName || ''}`.trim() || member.email,
          email: member.email,
          getAppUserId: member.id,
          getAppRole: member.role,
          workflowRoles: mappedRoles,
          status: member.status || 'active',
          nodeType: 'user',
          category: workflowCategory,
          metadata: {
            source: 'getapp-api',
            originalRole: member.role,
            canApprove: mappedRoles.includes('approver'),
            canExecute: mappedRoles.includes('executor'),
            notifications: true
          }
        });
      }
    }

    this.logger.log(`Mapped ${userNodes.length} GetApp users to workflow nodes`, {
      method: 'mapGetAppUsersToWorkflowNodes',
      workflowCategory,
      totalMembers: getAppMembers.length,
      mappedUsers: userNodes.length
    });

    return userNodes;
  }

  /**
   * Map GetApp member role to workflow-specific roles
   */
  private mapGetAppRoleToWorkflowRoles(getAppRole: string, workflowRoles: string[], workflowCategory: string): string[] {
    const roleMapping: Record<string, Record<string, string[]>> = {
      'project-owner': {
        'dev-workflow': ['approver', 'reviewer'],
        'qa-workflow': ['approver', 'stakeholder'],
        'product-owner-enhanced-workflow': ['executor', 'approver', 'owner'],
        'deploy-workflow': ['approver', 'stakeholder']
      },
      'project-admin': {
        'dev-workflow': ['executor', 'approver', 'reviewer'],
        'qa-workflow': ['executor', 'approver'],
        'product-owner-enhanced-workflow': ['approver', 'admin'],
        'deploy-workflow': ['executor', 'approver']
      },
      'project-member': {
        'dev-workflow': ['executor', 'contributor'],
        'qa-workflow': ['executor', 'tester'],
        'product-owner-enhanced-workflow': ['contributor'],
        'deploy-workflow': ['observer']
      }
    };

    // Get mapped roles for this GetApp role and workflow category
    const mappedRoles = roleMapping[getAppRole]?.[workflowCategory] || [];
    
    // Filter to only include roles that are actually defined for this workflow
    return mappedRoles.filter(role => 
      workflowRoles.some(workflowRole => 
        workflowRole.includes(role) || role === 'executor' || role === 'approver'
      )
    );
  }

  private calculateProjectHealthScore(workflows: any[]): number {
    if (workflows.length === 0) return 0;
    
    const activeCount = workflows.filter(w => w.status === 'active').length;
    const healthScore = (activeCount / workflows.length) * 100;
    
    return Math.round(healthScore);
  }
} 