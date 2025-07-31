import { Controller, Post, Get, Put, Delete, Body, Param, UseGuards, Query, NotFoundException, Req, UnauthorizedException, HttpException, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { Public } from '../../auth/public.decorator';
import { ProjectPolicyService, CreateProjectRequest, ProjectWorkflowSetup } from '../services/project-policy.service';
import { 
  ProjectOwnerWorkflowConfig, 
  DeviceTarget, 
  UserRole, 
  ProjectUser 
} from '../templates/project-owner-enhanced-workflow';
import { GetAppApiService } from '../../auth/getapp-api.service';

@Controller('workflow/projects')
@ApiTags('Project Policies')
export class ProjectPolicyController {
  constructor(
    private projectPolicyService: ProjectPolicyService,
    private getAppApiService: GetAppApiService,
  ) {}

  @Post('initialize')
  @UseGuards(GetAppSSOGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Initialize project with policy-based workflows',
    description: 'Creates a new project and automatically generates workflows based on the project type policy'
  })
  @ApiBody({
    description: 'Project initialization request',
    schema: {
      type: 'object',
      required: ['projectId', 'projectType'],
      properties: {
        projectId: { type: 'string', example: 'my-web-app' },
        projectType: { type: 'string', example: 'web-app' },
        environment: { type: 'string', enum: ['dev', 'qa', 'staging', 'production'], example: 'production' },
        autoCreateWorkflows: { type: 'boolean', example: true },
        customRoles: { type: 'array', items: { type: 'string' }, example: ['security-reviewer'] },
        customSettings: { type: 'object', example: { securityLevel: 'high' } }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Project initialized successfully with workflows' })
  async initializeProject(@Body() request: CreateProjectRequest): Promise<any> {
    return {
      success: true,
      data: await this.projectPolicyService.initializeProject(request),
      message: `Project ${request.projectId} initialized successfully`
    };
  }

  @Post('initialize-enhanced')
  @Public()
  @ApiOperation({ 
    summary: 'Initialize enhanced project with product owner workflow',
    description: 'Creates project with enhanced product owner workflow that manages users, roles, devices, and connects to other workflows'
  })
  @ApiBody({
    description: 'Enhanced project initialization request',
    schema: {
      type: 'object',
      required: ['projectId', 'projectType'],
      properties: {
        projectId: { type: 'string', example: 'my-enhanced-project' },
        projectType: { 
          type: 'string', 
          enum: ['web-app', 'microservice', 'web-app-enhanced', 'microservice-enhanced', 'software-development'],
          example: 'web-app' 
        },
        environment: { 
          type: 'string', 
          enum: ['dev', 'qa', 'staging', 'production'],
          example: 'production' 
        },
        enableEnhancedWorkflows: { 
          type: 'boolean', 
          example: true,
          description: 'Enable enhanced product owner workflow with user/role/device management' 
        },
        versionTesting: { 
          type: 'boolean', 
          example: true,
          description: 'Enable automatic version testing' 
        },
        autoCreateWorkflows: { type: 'boolean', example: true },
        customRoles: { 
          type: 'array', 
          items: { type: 'string' },
          example: ['security-reviewer', 'compliance-officer'] 
        },
        productOwnerConfig: {
          type: 'object',
          properties: {
            version: { type: 'string', example: '1.0.0' },
            users: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  userId: { type: 'string' },
                  email: { type: 'string' },
                  name: { type: 'string' },
                  roles: { type: 'array', items: { type: 'string' } },
                  active: { type: 'boolean' }
                }
              }
            },
            deviceTargets: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['mobile', 'web', 'desktop', 'tablet', 'smartwatch', 'iot'] },
                  platform: { type: 'string' },
                  version: { type: 'string' }
                }
              }
            }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Enhanced project initialized successfully with product owner workflow configuration' 
  })
  async initializeEnhancedProject(@Body() request: any): Promise<any> {
    return {
      success: true,
      data: await this.projectPolicyService.initializeEnhancedProject(request),
      message: `Enhanced project ${request.projectId} initialized with product owner workflow management`
    };
  }

  @Post(':projectId/version/:version/test')
  @Public()
  @ApiOperation({ 
    summary: 'Trigger version test workflow',
    description: 'Execute the enhanced product owner workflow for version testing'
  })
  @ApiParam({ name: 'projectId', description: 'Project identifier' })
  @ApiParam({ name: 'version', description: 'Version to test (e.g., 1.0.0)' })
  @ApiBody({
    description: 'Version test trigger data',
    schema: {
      type: 'object',
      properties: {
        testScope: { 
          type: 'string', 
          enum: ['full', 'regression', 'smoke', 'integration'],
          example: 'full' 
        },
        targetDevices: {
          type: 'array',
          items: { type: 'string' },
          example: ['web', 'mobile-ios', 'mobile-android']
        },
        skipStages: {
          type: 'array',
          items: { type: 'string' },
          example: ['stakeholder-approval']
        },
        priority: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
          example: 'high'
        }
      }
    }
  })
  @ApiResponse({ status: 200, description: 'Version test workflow triggered successfully' })
  async triggerVersionTest(
    @Param('projectId') projectId: string,
    @Param('version') version: string,
    @Body() triggerData?: any
  ): Promise<any> {
    return {
      success: true,
      data: await this.projectPolicyService.triggerVersionTest(projectId, version, triggerData),
      message: `Version test workflow triggered for ${projectId} v${version}`
    };
  }

  @Get(':projectId/product-owner-config')
  @Public()
  @ApiOperation({ 
    summary: 'Get product owner workflow configuration',
    description: 'Retrieve current user/role/device configuration for the project'
  })
  @ApiParam({ name: 'projectId', description: 'Project identifier' })
  @ApiResponse({ 
    status: 200, 
    description: 'Product owner configuration retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        version: { type: 'string' },
        projectType: { type: 'string' },
        users: { type: 'array' },
        roles: { type: 'array' },
        deviceTargets: { type: 'array' },
        workflowConnections: { type: 'array' },
        testConfiguration: { type: 'object' },
        notificationSettings: { type: 'object' }
      }
    }
  })
  async getProductOwnerConfig(@Param('projectId') projectId: string): Promise<any> {
    const config = await this.projectPolicyService.getProductOwnerConfig(projectId);
    
    if (!config) {
      throw new NotFoundException(`Product owner configuration not found for project ${projectId}`);
    }

    return {
      success: true,
      data: config,
      message: 'Product owner configuration retrieved successfully'
    };
  }

  @Put(':projectId/product-owner-config')
  @Public()
  @ApiOperation({ 
    summary: 'Update product owner workflow configuration',
    description: 'Update user/role/device configuration for the enhanced product owner workflow'
  })
  @ApiParam({ name: 'projectId', description: 'Project identifier' })
  @ApiBody({
    description: 'Updated product owner configuration',
    schema: {
      type: 'object',
      properties: {
        version: { type: 'string', example: '1.1.0' },
        users: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              userId: { type: 'string', example: 'user-001' },
              email: { type: 'string', example: 'user@company.com' },
              name: { type: 'string', example: 'John Doe' },
              roles: { type: 'array', items: { type: 'string' }, example: ['project-contributor'] },
              deviceAssignments: { type: 'array' },
              active: { type: 'boolean', example: true }
            }
          }
        },
        roles: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              roleId: { type: 'string', example: 'custom-role-1' },
              roleName: { type: 'string', example: 'Custom Role' },
              permissions: { type: 'array', items: { type: 'string' } },
              deviceAccess: { type: 'array' },
              workflow_access: { type: 'array', items: { type: 'string' } }
            }
          }
        },
        deviceTargets: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['mobile', 'web', 'desktop', 'tablet', 'smartwatch', 'iot'] },
              platform: { type: 'string', example: 'iOS' },
              version: { type: 'string', example: '17+' },
              specifications: { type: 'object' }
            }
          }
        },
        testConfiguration: {
          type: 'object',
          properties: {
            enabledTestTypes: { type: 'array', items: { type: 'string' } },
            deviceCoverage: { type: 'number', example: 90 },
            minSuccessRate: { type: 'number', example: 95 },
            maxExecutionTime: { type: 'number', example: 8 }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 200, description: 'Product owner configuration updated successfully' })
  async updateProductOwnerConfig(
    @Param('projectId') projectId: string,
    @Body() config: Partial<ProjectOwnerWorkflowConfig>
  ): Promise<any> {
    return {
      success: true,
      data: await this.projectPolicyService.updateProductOwnerConfig(projectId, config),
      message: 'Product owner configuration updated successfully'
    };
  }

  @Get(':projectId/enhanced-status')
  @Public()
  @ApiOperation({ 
    summary: 'Get enhanced project status',
    description: 'Get status of all enhanced workflows and their connections for the project'
  })
  @ApiParam({ name: 'projectId', description: 'Project identifier' })
  @ApiResponse({ 
    status: 200, 
    description: 'Enhanced project status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        projectId: { type: 'string' },
        hasEnhancedWorkflows: { type: 'boolean' },
        productOwnerWorkflow: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            lastExecution: { type: 'string' },
            configuredUsers: { type: 'number' },
            configuredRoles: { type: 'number' },
            targetDevices: { type: 'number' },
            connectedWorkflows: { type: 'array' }
          }
        },
        connectedWorkflows: { type: 'array' },
        recentVersionTests: { type: 'array' }
      }
    }
  })
  async getEnhancedProjectStatus(@Param('projectId') projectId: string): Promise<any> {
    const workflows = await this.projectPolicyService.getProjectWorkflows(projectId);
    const config = await this.projectPolicyService.getProductOwnerConfig(projectId);
    
    const enhancedWorkflow = workflows.find(w => 
              w.category === 'product-owner-enhanced-workflow'
    );

    const connectedWorkflows = workflows.filter(w => 
              ['dev-workflow', 'qa-workflow', 'deploy-workflow'].includes(w.category)
    );

    return {
      success: true,
      data: {
        projectId,
        hasEnhancedWorkflows: !!enhancedWorkflow,
        productOwnerWorkflow: enhancedWorkflow ? {
          status: enhancedWorkflow.status,
          lastExecution: enhancedWorkflow.lastExecutionAt,
          configuredUsers: config?.users?.length || 0,
          configuredRoles: config?.roles?.length || 0,
          targetDevices: config?.deviceTargets?.length || 0,
          connectedWorkflows: config?.workflowConnections?.map(c => c.targetWorkflowCategory) || []
        } : null,
        connectedWorkflows: connectedWorkflows.map(w => ({
          category: w.category,
          status: w.status,
          lastExecution: w.lastExecutionAt
        })),
        recentVersionTests: [] // TODO: Implement version test history
      },
      message: 'Enhanced project status retrieved successfully'
    };
  }

  @Get(':projectId/workflows')
  @Public()
  @ApiOperation({ summary: 'Get all workflows for a project' })
  @ApiParam({ name: 'projectId', description: 'Project identifier' })
  @ApiResponse({ status: 200, description: 'List of project workflows' })
  async getProjectWorkflows(@Param('projectId') projectId: string): Promise<any[]> {
    return this.projectPolicyService.getProjectWorkflows(projectId);
  }

  @Get(':projectId/stats')
  @Public()
  @ApiOperation({ summary: 'Get project workflow statistics' })
  @ApiParam({ name: 'projectId', description: 'Project identifier' })
  @ApiResponse({ status: 200, description: 'Project workflow statistics' })
  async getProjectStats(@Param('projectId') projectId: string): Promise<any> {
    return this.projectPolicyService.getProjectStats(projectId);
  }

  @Get('preview')
  @Public()
  @ApiOperation({ summary: 'Preview project workflow setup' })
  @ApiQuery({ name: 'projectType', description: 'Project type (e.g., web-app, microservice)' })
  @ApiQuery({ name: 'environment', required: false, description: 'Environment (dev, qa, staging, production)' })
  @ApiResponse({ status: 200, description: 'Project workflow preview' })
  async previewProject(@Query('projectType') projectType: string, @Query('environment') environment?: string): Promise<any> {
    const preview = await this.projectPolicyService.previewProjectWorkflows(projectType);
    return {
      success: true,
      data: preview,
      message: `Project preview for ${projectType} generated successfully`
    };
  }

  @Get('policies/:projectType')
  @Public()
  @ApiOperation({ summary: 'Get project policy for a project type' })
  @ApiParam({ name: 'projectType', description: 'Type of project (e.g., web-app, microservice)' })
  @ApiResponse({ status: 200, description: 'Project policy definition' })
  async getProjectPolicy(@Param('projectType') projectType: string): Promise<any> {
    const policy = await this.projectPolicyService.getProjectPolicy(projectType);
    return policy.toDTO();
  }

  @Post('demo/web-app')
  @Public()
  @ApiOperation({ summary: 'Demo: Create a web app project with all role-based workflows' })
  @ApiResponse({ status: 201, description: 'Demo web app project created' })
  async createDemoWebApp(): Promise<ProjectWorkflowSetup> {
    const demoRequest: CreateProjectRequest = {
      projectId: `demo-webapp-${Date.now()}`,
      projectType: 'web-app',
      environment: 'production',
      autoCreateWorkflows: true,
    };

    return this.projectPolicyService.initializeProject(demoRequest);
  }

  @Post('demo/microservice')
  @Public()
  @ApiOperation({ summary: 'Demo: Create a microservice project with role-based workflows' })
  @ApiResponse({ status: 201, description: 'Demo microservice project created' })
  async createDemoMicroservice(): Promise<ProjectWorkflowSetup> {
    const demoRequest: CreateProjectRequest = {
      projectId: `demo-microservice-${Date.now()}`,
      projectType: 'microservice',
      environment: 'production',
      autoCreateWorkflows: true,
    };

    return this.projectPolicyService.initializeProject(demoRequest);
  }

  @Get('templates/roles')
  @Public()
  @ApiOperation({ summary: 'List all available role-based workflow templates' })
  @ApiResponse({ status: 200, description: 'Available role templates' })
  async getRoleTemplates(): Promise<any> {
    return {
      availableRoles: [
        {
          role: 'dev',
          category: 'dev-workflow',
          description: 'Development workflow for code changes, testing, and deployment to dev environment',
          stages: ['code-review-request', 'dev-approval', 'run-dev-tests', 'deploy-to-dev', 'notify-dev-complete'],
        },
        {
          role: 'qa',
          category: 'qa-workflow',
          description: 'QA workflow for testing, validation, and quality assurance',
          stages: ['qa-assignment', 'automated-qa-tests', 'manual-qa-testing', 'qa-sign-off', 'notify-qa-complete'],
        },
        {
          role: 'product-owner',
          category: 'product-owner-workflow',
          description: 'Product Owner workflow for feature approval and business validation',
          stages: ['feature-review-request', 'business-requirements-check', 'stakeholder-demo', 'go-no-go-decision', 'notify-po-decision'],
        },
        {
          role: 'product-owner-enhanced',
          category: 'product-owner-enhanced-workflow',
          description: 'Enhanced Product Owner workflow with user/role/device management and cross-workflow orchestration',
          stages: ['version-initialization', 'define-users-and-roles', 'validate-device-compatibility', 'establish-workflow-connections', 'stakeholder-approval', 'deploy-user-configuration'],
        },
        {
          role: 'deploy',
          category: 'deploy-workflow',
          description: 'Deployment workflow for production releases and rollback procedures',
          stages: ['pre-deployment-checks', 'deployment-approval', 'maintenance-window', 'production-deployment', 'post-deployment-validation', 'deployment-sign-off', 'notify-deployment-complete'],
        },
      ],
      supportedProjectTypes: [
        {
          type: 'web-app',
          description: 'Standard web application development lifecycle',
          defaultWorkflows: ['dev-workflow', 'qa-workflow', 'product-owner-workflow', 'deploy-workflow'],
        },
        {
          type: 'web-app-enhanced',
          description: 'Enhanced web application with user/device management',
          defaultWorkflows: ['dev-workflow', 'qa-workflow', 'product-owner-enhanced-workflow', 'deploy-workflow'],
        },
        {
          type: 'microservice',
          description: 'Microservice development and deployment pipeline',
          defaultWorkflows: ['dev-workflow', 'qa-workflow', 'deploy-workflow'],
        },
        {
          type: 'microservice-enhanced',
          description: 'Enhanced microservice with cross-service orchestration',
          defaultWorkflows: ['dev-workflow', 'qa-workflow', 'product-owner-enhanced-workflow', 'deploy-workflow'],
        },
      ],
    };
  }

  // ==========================================
  // POLICY MANAGEMENT ENDPOINTS
  // ==========================================

  @Get('policies')
  @Public()
  @ApiOperation({ summary: 'List all project policies' })
  @ApiResponse({ status: 200, description: 'List of all policies' })
  async listPolicies() {
    return this.projectPolicyService.listPolicies();
  }

  @Get('policies/:id')
  @Public()
  @ApiOperation({ summary: 'Get a specific policy by ID' })
  @ApiParam({ name: 'id', description: 'Policy ID' })
  @ApiResponse({ status: 200, description: 'Policy details' })
  async getPolicyById(@Param('id') id: string) {
    return this.projectPolicyService.getPolicyById(id);
  }

  @Post('policies')
  @Public()
  @ApiOperation({ summary: 'Create a new project policy' })
  @ApiBody({ 
    description: 'Policy definition',
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'E-commerce Project Policy' },
        description: { type: 'string', example: 'Policy for e-commerce projects with payment workflows' },
        projectType: { type: 'string', example: 'e-commerce' },
        version: { type: 'number', example: 1 },
        workflows: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: { type: 'string', example: 'payment' },
              templateName: { type: 'string', example: 'payment-processing' },
              required: { type: 'boolean', example: true },
              autoCreate: { type: 'boolean', example: true },
              roles: { type: 'array', items: { type: 'string' }, example: ['finance', 'admin'] }
            }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Policy created successfully' })
  async createPolicy(@Body() policyData: any) {
    return this.projectPolicyService.createPolicy(policyData);
  }

  @Put('policies/:id')
  @Public()
  @ApiOperation({ summary: 'Update an existing policy' })
  @ApiParam({ name: 'id', description: 'Policy ID' })
  @ApiBody({ 
    description: 'Updated policy definition',
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        projectType: { type: 'string' },
        version: { type: 'number' },
        workflows: { type: 'array' }
      }
    }
  })
  @ApiResponse({ status: 200, description: 'Policy updated successfully' })
  async updatePolicy(@Param('id') id: string, @Body() policyData: any) {
    return this.projectPolicyService.updatePolicy(id, policyData);
  }

  @Delete('policies/:id')
  @Public()
  @ApiOperation({ summary: 'Delete a policy' })
  @ApiParam({ name: 'id', description: 'Policy ID' })
  @ApiResponse({ status: 200, description: 'Policy deleted successfully' })
  async deletePolicy(@Param('id') id: string) {
    return this.projectPolicyService.deletePolicy(id);
  }

  @Get('getapp/list')
  @UseGuards(GetAppSSOGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'List GetApp projects for workflow initialization',
    description: 'Fetches actual GetApp projects that can be used for workflow initialization'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'List of GetApp projects',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        projects: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              name: { type: 'string' },
              description: { type: 'string' },
              members: { type: 'array' },
              suggestedProjectType: { type: 'string' }
            }
          }
        }
      }
    }
  })
  async listGetAppProjects(@Req() req: any): Promise<any> {
    try {
      // Get GetApp token from the authenticated request
      const token = req.keycloak_token || req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        throw new UnauthorizedException('GetApp token required');
      }

      // Fetch projects from GetApp API
      const projectsResponse = await this.getAppApiService.getProjects(token);
      const projects = projectsResponse.data;
      
      // Add suggested project types based on project names/descriptions
      const enrichedProjects = projects.map((project: any) => ({
        ...project,
        suggestedProjectType: this.suggestProjectType(project.name || '', project.description || '')
      }));

      return {
        success: true,
        projects: enrichedProjects,
        message: `Found ${enrichedProjects.length} GetApp projects`
      };
    } catch (error) {
      throw new HttpException(
        `Failed to fetch GetApp projects: ${(error as any).message}`,
        HttpStatus.BAD_REQUEST
      );
    }
  }

  @Post('getapp/:projectId/initialize')
  @UseGuards(GetAppSSOGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Initialize workflows for a specific GetApp project',
    description: 'Creates workflows for an existing GetApp project using its real ID and data'
  })
  @ApiParam({ name: 'projectId', description: 'GetApp Project ID (numeric)', example: '1' })
  @ApiBody({
    description: 'GetApp project workflow initialization',
    schema: {
      type: 'object',
      required: ['projectType'],
      properties: {
        projectType: { 
          type: 'string', 
          enum: ['web-app', 'microservice', 'web-app-enhanced', 'microservice-enhanced'],
          example: 'microservice' 
        },
        enableEnhancedWorkflows: { 
          type: 'boolean', 
          example: true,
          description: 'Enable enhanced product owner workflow' 
        },
        environment: { 
          type: 'string', 
          enum: ['dev', 'qa', 'staging', 'production'],
          example: 'production' 
        },
        autoCreateWorkflows: { type: 'boolean', example: true },
        productOwnerConfig: {
          type: 'object',
          properties: {
            version: { type: 'string', example: '1.0.0' },
            deviceTargets: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['mobile', 'web', 'desktop', 'tablet'] },
                  platform: { type: 'string' }
                }
              }
            }
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Workflows initialized for GetApp project' 
  })
  async initializeGetAppProject(
    @Param('projectId') projectId: string,
    @Body() request: any,
    @Req() req: any
  ): Promise<any> {
    try {
      // Get GetApp token from the authenticated request
      const token = req.keycloak_token || req.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        throw new UnauthorizedException('GetApp token required');
      }

      // Fetch the specific project from GetApp API
      const getAppProject = await this.getAppApiService.getProject(token, projectId);
      
      if (!getAppProject) {
        throw new NotFoundException(`GetApp project with ID ${projectId} not found`);
      }

            // Prepare the initialization request using GetApp project data
      const initRequest = {
        projectId: `getapp-${projectId}`, // Prefix to avoid conflicts
        projectName: getAppProject.name,
        projectType: request.projectType,
        environment: request.environment || 'production',
        enableEnhancedWorkflows: request.enableEnhancedWorkflows || false,
        versionTesting: request.versionTesting || false,
        autoCreateWorkflows: request.autoCreateWorkflows !== false,
        productOwnerConfig: request.productOwnerConfig || {},
        // Add GetApp project metadata
        getAppProjectData: {
          originalId: getAppProject.id,
          name: getAppProject.name,
          description: getAppProject.description,
          members: (getAppProject as any).members || []
        },
        // Add GetApp token for user integration
        getAppToken: token
      };

      // Initialize workflows
      const result = request.enableEnhancedWorkflows 
        ? await this.projectPolicyService.initializeEnhancedProject(initRequest)
        : await this.projectPolicyService.initializeProject(initRequest);

      return {
        success: true,
        data: {
          ...result,
                     getAppProject: {
             id: getAppProject.id,
             name: getAppProject.name,
             description: getAppProject.description,
             members: (getAppProject as any).members || []
           }
        },
        message: `Workflows initialized for GetApp project "${getAppProject.name}" (ID: ${projectId})`
      };
    } catch (error) {
      throw new HttpException(
        `Failed to initialize GetApp project workflows: ${(error as any).message}`,
        HttpStatus.BAD_REQUEST
      );
    }
  }

  /**
   * Suggest project type based on project name and description
   */
  private suggestProjectType(name: string, description: string): string {
    const content = (name + ' ' + description).toLowerCase();
    
    if (content.includes('ui') || content.includes('frontend') || content.includes('react') || content.includes('vue') || content.includes('angular')) {
      return 'web-app';
    }
    
    if (content.includes('api') || content.includes('service') || content.includes('microservice') || content.includes('backend') || content.includes('server')) {
      return 'microservice';
    }
    
    if (content.includes('app') || content.includes('application')) {
      return 'web-app';
    }
    
    // Default suggestion
    return 'microservice';
  }
} 