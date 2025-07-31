import { Controller, Post, Get, Put, Delete, Body, Param, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt.guard';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { Public } from '../../auth/public.decorator';
import { ProjectPolicyService } from '../services/project-policy.service';
import { ProjectPolicyDef } from '../entities/project-policy.entity';

@Controller('admin/workflow')
@ApiTags('Admin - Workflow Management')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly projectPolicyService: ProjectPolicyService) {}

  // ==========================================
  // POLICY MANAGEMENT (Admin Only)
  // ==========================================

  @Get('policies')
  @ApiOperation({ summary: 'List all organization policies (Admin)' })
  @ApiResponse({ status: 200, description: 'List of all policies' })
  async listPolicies() {
    return {
      success: true,
      data: await this.projectPolicyService.listPolicies(),
      message: 'Policies retrieved successfully'
    };
  }

  @Get('policies/:id')
  @ApiOperation({ summary: 'Get specific policy details (Admin)' })
  @ApiParam({ name: 'id', description: 'Policy ID' })
  @ApiResponse({ status: 200, description: 'Policy details' })
  async getPolicyById(@Param('id') id: string) {
    return {
      success: true,
      data: await this.projectPolicyService.getPolicyById(id),
      message: 'Policy retrieved successfully'
    };
  }

  @Post('policies')
  @ApiOperation({ summary: 'Create new policy (Admin Only)' })
  @ApiBody({ 
    description: 'Policy definition with workflow templates for each role',
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'Enterprise Web App Policy' },
        description: { type: 'string', example: 'Complete workflow policy for enterprise web applications' },
        projectType: { type: 'string', example: 'web-app' },
        policyDef: {
          type: 'object',
          properties: {
            projectType: { type: 'string' },
            version: { type: 'number' },
            description: { type: 'string' },
            workflows: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  category: { type: 'string', example: 'dev-workflow-on-project' },
                  templateName: { type: 'string', example: 'dev-template' },
                  required: { type: 'boolean' },
                  autoCreate: { type: 'boolean' },
                  roles: { type: 'array', items: { type: 'string' } }
                }
              }
            }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 201, description: 'Policy created successfully' })
  async createPolicy(@Body() policyData: {
    name: string;
    description: string;
    projectType: string;
    policyDef: ProjectPolicyDef;
  }) {
          return {
        success: true,
        data: await this.projectPolicyService.createPolicy(policyData),
        message: 'Policy created successfully'
      };
  }

  @Put('policies/:id')
  @ApiOperation({ summary: 'Update existing policy (Admin Only)' })
  @ApiParam({ name: 'id', description: 'Policy ID' })
  @ApiResponse({ status: 200, description: 'Policy updated successfully' })
  async updatePolicy(@Param('id') id: string, @Body() updateData: any) {
    return {
      success: true,
      data: await this.projectPolicyService.updatePolicy(id, updateData),
      message: 'Policy updated successfully'
    };
  }

  @Delete('policies/:id')
  @ApiOperation({ summary: 'Delete policy (Admin Only)' })
  @ApiParam({ name: 'id', description: 'Policy ID' })
  @ApiResponse({ status: 200, description: 'Policy deleted successfully' })
  async deletePolicy(@Param('id') id: string) {
    return {
      success: true,
      data: await this.projectPolicyService.deletePolicy(id),
      message: 'Policy deleted successfully'
    };
  }

  // ==========================================
  // TEMPLATE MANAGEMENT (Admin Only)
  // ==========================================

  @Get('templates/roles')
  @ApiOperation({ summary: 'Get available role-based workflow templates (Admin)' })
  @ApiResponse({ status: 200, description: 'Available role templates' })
  async getRoleTemplates() {
    return {
      success: true,
      data: await this.projectPolicyService.getRoleTemplates(),
      message: 'Role templates retrieved successfully'
    };
  }

  @Post('templates/preview')
  @ApiOperation({ summary: 'Preview workflow template before policy creation (Admin)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        templateName: { type: 'string', example: 'dev-template' },
        projectType: { type: 'string', example: 'web-app' },
        customizations: { type: 'object' }
      }
    }
  })
  @ApiResponse({ status: 200, description: 'Template preview' })
  async previewTemplate(@Body() previewData: {
    templateName: string;
    projectType: string;
    customizations?: any;
  }) {
    return {
      success: true,
      data: await this.projectPolicyService.previewTemplate(previewData),
      message: 'Template preview generated successfully'
    };
  }

  // ==========================================
  // ORGANIZATION STATS (Admin Only)
  // ==========================================

  @Get('stats/organization')
  @ApiOperation({ summary: 'Get organization workflow statistics (Admin)' })
  @ApiResponse({ status: 200, description: 'Organization statistics' })
  async getOrganizationStats() {
    return {
      success: true,
      data: await this.projectPolicyService.getOrganizationStats(),
      message: 'Organization statistics retrieved successfully'
    };
  }
} 