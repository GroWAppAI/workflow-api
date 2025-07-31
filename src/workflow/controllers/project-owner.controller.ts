import { Controller, Post, Get, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { Public } from '../../auth/public.decorator';
import { ProjectPolicyService } from '../services/project-policy.service';

export interface CreateProjectRequest {
  projectId: string;
  projectName: string;
  projectType: string;
  description?: string;
  environment: 'dev' | 'qa' | 'staging' | 'production';
  teamMembers?: {
    role: string;
    email: string;
    name: string;
  }[];
  customSettings?: Record<string, any>;
}

@Controller('projects')
@ApiTags('Project Owner - Project Management')
export class ProjectOwnerController {
  constructor(private readonly projectPolicyService: ProjectPolicyService) {}

  // ==========================================
  // PROJECT CREATION & MANAGEMENT
  // ==========================================

  @Post()
  @Public()
  @ApiOperation({ 
    summary: 'Create new project (Project Owner)',
    description: 'Creates a new project and automatically generates workflows based on organization policies'
  })
  @ApiBody({
    description: 'Project creation request',
    schema: {
      type: 'object',
      required: ['projectId', 'projectName', 'projectType', 'environment'],
      properties: {
        projectId: { 
          type: 'string', 
          example: 'my-ecommerce-app',
          description: 'Unique project identifier'
        },
        projectName: { 
          type: 'string', 
          example: 'My E-commerce App',
          description: 'Human readable project name'
        },
        projectType: { 
          type: 'string', 
          example: 'web-app',
          description: 'Type of project (must match existing policy)'
        },
        description: { 
          type: 'string', 
          example: 'Modern e-commerce platform with React and Node.js'
        },
        environment: {
          type: 'string',
          enum: ['dev', 'qa', 'staging', 'production'],
          example: 'production'
        },
        teamMembers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              role: { type: 'string', example: 'dev-lead' },
              email: { type: 'string', example: 'john@company.com' },
              name: { type: 'string', example: 'John Smith' }
            }
          }
        },
        customSettings: {
          type: 'object',
          example: {
            notifications: true,
            slackChannel: '#my-project',
            approvalTimeout: '24h'
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Project created successfully with auto-generated workflows',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            project: {
              type: 'object',
              properties: {
                projectId: { type: 'string' },
                projectName: { type: 'string' },
                projectType: { type: 'string' },
                status: { type: 'string' },
                createdAt: { type: 'string' }
              }
            },
            workflowsCreated: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string' },
                  n8nWorkflowId: { type: 'string' },
                  status: { type: 'string' },
                  autoCreated: { type: 'boolean' }
                }
              }
            },
            policiesApplied: {
              type: 'object',
              properties: {
                policyId: { type: 'string' },
                policyName: { type: 'string' },
                version: { type: 'number' }
              }
            }
          }
        },
        message: { type: 'string' }
      }
    }
  })
  async createProject(@Body() request: CreateProjectRequest) {
    try {
      const result = await this.projectPolicyService.createProjectWithWorkflows(request);
      
      return {
        success: true,
        data: result,
        message: `Project '${request.projectName}' created successfully with ${result.workflowsCreated.length} workflows`
      };
    } catch (error) {
      return {
        success: false,
        error: (error as any).message,
        message: 'Failed to create project'
      };
    }
  }

  @Get(':projectId')
  @Public()
  @ApiOperation({ summary: 'Get project details and workflows (Project Owner)' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({ status: 200, description: 'Project details with associated workflows' })
  async getProject(@Param('projectId') projectId: string) {
    return {
      success: true,
      data: await this.projectPolicyService.getProjectDetails(projectId),
      message: 'Project details retrieved successfully'
    };
  }

  @Get(':projectId/workflows')
  @Public()
  @ApiOperation({ summary: 'Get all workflows for a project (Project Owner)' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({ status: 200, description: 'List of project workflows' })
  async getProjectWorkflows(@Param('projectId') projectId: string) {
    return {
      success: true,
      data: await this.projectPolicyService.getProjectWorkflows(projectId),
      message: 'Project workflows retrieved successfully'
    };
  }

  @Post(':projectId/workflows/manual')
  @Public()
  @ApiOperation({ 
    summary: 'Manually create additional workflow for project (Project Owner)',
    description: 'Create workflows that were not auto-created (e.g., optional workflows)'
  })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        workflowCategory: { 
          type: 'string', 
          example: 'product-owner-workflow-on-project',
          description: 'Type of workflow to create'
        },
        customizations: {
          type: 'object',
          example: {
            approvers: ['product-owner@company.com'],
            notificationChannels: ['#product-team']
          }
        }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Manual workflow created successfully' })
  async createManualWorkflow(
    @Param('projectId') projectId: string,
    @Body() request: { 
      workflowCategory: string; 
      customizations?: Record<string, any> 
    }
  ) {
    return {
      success: true,
      data: await this.projectPolicyService.createManualWorkflow(
        projectId, 
        request.workflowCategory, 
        request.customizations
      ),
      message: 'Manual workflow created successfully'
    };
  }

  @Put(':projectId')
  @Public()
  @ApiOperation({ summary: 'Update project settings (Project Owner)' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({ status: 200, description: 'Project updated successfully' })
  async updateProject(
    @Param('projectId') projectId: string,
    @Body() updateData: Partial<CreateProjectRequest>
  ) {
    return {
      success: true,
      data: await this.projectPolicyService.updateProject(projectId, updateData),
      message: 'Project updated successfully'
    };
  }

  // ==========================================
  // PROJECT WORKFLOW MANAGEMENT
  // ==========================================

  @Get(':projectId/status')
  @Public()
  @ApiOperation({ summary: 'Get project workflow status overview (Project Owner)' })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({ status: 200, description: 'Project workflow status' })
  async getProjectStatus(@Param('projectId') projectId: string) {
    return {
      success: true,
      data: await this.projectPolicyService.getProjectStatus(projectId),
      message: 'Project status retrieved successfully'
    };
  }

  @Get()
  @Public()
  @ApiOperation({ summary: 'List all projects for current user (Project Owner)' })
  @ApiResponse({ status: 200, description: 'List of user projects' })
  async listMyProjects(@Query('status') status?: string) {
    return {
      success: true,
      data: await this.projectPolicyService.listProjectsByOwner('current-user', status),
      message: 'Projects retrieved successfully'
    };
  }

  // ==========================================
  // AVAILABLE POLICIES & TEMPLATES
  // ==========================================

  @Get('available/project-types')
  @Public()
  @ApiOperation({ 
    summary: 'Get available project types (Project Owner)',
    description: 'Returns project types that have active policies defined by admin'
  })
  @ApiResponse({ status: 200, description: 'Available project types with their policies' })
  async getAvailableProjectTypes() {
    return {
      success: true,
      data: await this.projectPolicyService.getAvailableProjectTypes(),
      message: 'Available project types retrieved successfully'
    };
  }

  @Get('preview/:projectType')
  @Public()
  @ApiOperation({ 
    summary: 'Preview workflows for project type (Project Owner)',
    description: 'Shows what workflows will be created for a specific project type'
  })
  @ApiParam({ name: 'projectType', description: 'Project type to preview' })
  @ApiResponse({ status: 200, description: 'Preview of workflows that will be created' })
  async previewProjectWorkflows(@Param('projectType') projectType: string) {
    return {
      success: true,
      data: await this.projectPolicyService.previewProjectWorkflows(projectType),
      message: 'Project workflow preview generated successfully'
    };
  }
} 