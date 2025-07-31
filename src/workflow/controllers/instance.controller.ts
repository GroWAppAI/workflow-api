import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, HttpStatus, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { InstanceService } from '../services/instance.service';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { User } from '../../auth/user.decorator';
import { Public } from '../../auth/public.decorator';
import { 
  CreateInstanceDto, 
  UpdateInstanceDto, 
  TriggerInstanceDto,
  InstanceResponseDto, 
  InstanceListResponseDto,
  InstanceActionResponseDto 
} from '../dto/instance.dto';
import { InstanceStatus } from '../entities/workflow-instance.entity';

interface UserInfo {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

@ApiTags('Instances')
@Controller('api/instances')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class InstanceController {
  constructor(private readonly instanceService: InstanceService) {}

  // Phase 2 Enhanced Features - Bulk Operations (moved to top for route priority)

  @Post('bulk/start')
  @Public()
  @ApiOperation({ 
    summary: 'Bulk start instances',
    description: 'Starts multiple workflow instances simultaneously. Useful for batch processing.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instances started successfully' 
  })
  async bulkStartInstances(
    @Body() body: { instanceIds: string[] },
    @User() user?: UserInfo
  ): Promise<{ success: string[], failed: string[] }> {
    const userId = user?.id || 'test-user';
    const userName = user?.name || 'Test User';
    const results: { success: string[], failed: string[] } = { success: [], failed: [] };
    
    for (const instanceId of body.instanceIds) {
      try {
        await this.instanceService.startInstance(instanceId, userId, userName);
        results.success.push(instanceId);
      } catch (error) {
        results.failed.push(instanceId);
      }
    }
    
    return results;
  }

  @Post('bulk/cancel')
  @Public()
  @ApiOperation({ 
    summary: 'Bulk cancel instances',
    description: 'Cancels multiple workflow instances simultaneously.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instances cancelled successfully' 
  })
  async bulkCancelInstances(
    @Body() body: { instanceIds: string[] },
    @User() user?: UserInfo
  ): Promise<{ success: string[], failed: string[] }> {
    const userId = user?.id || 'test-user';
    const userName = user?.name || 'Test User';
    const results: { success: string[], failed: string[] } = { success: [], failed: [] };
    
    for (const instanceId of body.instanceIds) {
      try {
        await this.instanceService.cancelInstance(instanceId, userId, userName);
        results.success.push(instanceId);
      } catch (error) {
        results.failed.push(instanceId);
      }
    }
    
    return results;
  }

  @Post()
  @ApiOperation({ 
    summary: 'Create workflow instance from template',
    description: 'Creates a new workflow instance from an active policy template. Initializes all steps in pending status and sets up execution tracking.'
  })
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Instance created successfully',
    type: InstanceResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid template or instance data' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Template not found or inactive' 
  })
  async createInstance(
    @Body() createDto: CreateInstanceDto,
    @User() user: UserInfo
  ): Promise<InstanceResponseDto> {
    return this.instanceService.createInstance(createDto, user.id, user.name);
  }

  @Get()
  @Public()
  @ApiOperation({ 
    summary: 'List workflow instances',
    description: 'Retrieves a paginated list of workflow instances with optional filtering by status, template, and assignee.'
  })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 20)' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'running', 'completed', 'failed', 'cancelled', 'paused'], description: 'Filter by instance status' })
  @ApiQuery({ name: 'templateId', required: false, description: 'Filter by template ID' })
  @ApiQuery({ name: 'assignedTo', required: false, description: 'Filter by assigned user' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instances retrieved successfully',
    type: InstanceListResponseDto 
  })
  async listInstances(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: InstanceStatus,
    @Query('templateId') templateId?: string,
    @Query('assignedTo') assignedTo?: string
  ): Promise<InstanceListResponseDto> {
    return this.instanceService.listInstances(
      page || 1,
      limit || 20,
      status,
      templateId,
      assignedTo
    );
  }

  @Get('monitoring/dashboard')
  @Public()
  @ApiOperation({ 
    summary: 'Get instance monitoring dashboard',
    description: 'Retrieves aggregated statistics for instance monitoring and dashboard display.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Dashboard data retrieved successfully' 
  })
  async getMonitoringDashboard(): Promise<any> {
    return this.instanceService.getMonitoringDashboard();
  }

  @Get('monitoring/performance')
  @Public()
  @ApiOperation({ 
    summary: 'Get performance metrics',
    description: 'Retrieves performance metrics for workflow instances including execution times and success rates.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Performance metrics retrieved successfully' 
  })
  async getPerformanceMetrics(): Promise<any> {
    return this.instanceService.getPerformanceMetrics();
  }

  @Get(':id')
  @Public()
  @ApiOperation({ 
    summary: 'Get instance by ID',
    description: 'Retrieves a specific workflow instance with all its steps, execution stats, and template information.'
  })
  @ApiParam({ name: 'id', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instance retrieved successfully',
    type: InstanceResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Instance not found' 
  })
  async getInstance(@Param('id') id: string): Promise<InstanceResponseDto> {
    return this.instanceService.getInstance(id);
  }

  @Put(':id')
  @ApiOperation({ 
    summary: 'Update instance',
    description: 'Updates an existing workflow instance. Can modify status, context, variables, and assignment.'
  })
  @ApiParam({ name: 'id', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instance updated successfully',
    type: InstanceResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Instance not found' 
  })
  async updateInstance(
    @Param('id') id: string,
    @Body() updateDto: UpdateInstanceDto,
    @User() user: UserInfo
  ): Promise<InstanceResponseDto> {
    return this.instanceService.updateInstance(id, updateDto, user.id, user.name);
  }

  @Post(':id/start')
  @ApiOperation({ 
    summary: 'Start instance execution',
    description: 'Initiates the execution of a workflow instance. Changes status to running and begins processing steps.'
  })
  @ApiParam({ name: 'id', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instance started successfully',
    type: InstanceActionResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Instance cannot be started' 
  })
  async startInstance(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<InstanceActionResponseDto> {
    return this.instanceService.startInstance(id, user.id, user.name);
  }

  @Post(':id/pause')
  @ApiOperation({ 
    summary: 'Pause instance execution',
    description: 'Pauses the execution of a running workflow instance. Current step continues, but no new steps are started.'
  })
  @ApiParam({ name: 'id', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instance paused successfully',
    type: InstanceActionResponseDto 
  })
  async pauseInstance(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<InstanceActionResponseDto> {
    return this.instanceService.pauseInstance(id, user.id, user.name);
  }

  @Post(':id/cancel')
  @ApiOperation({ 
    summary: 'Cancel instance execution',
    description: 'Cancels the execution of a workflow instance. Stops all pending and running steps.'
  })
  @ApiParam({ name: 'id', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instance cancelled successfully',
    type: InstanceActionResponseDto 
  })
  async cancelInstance(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<InstanceActionResponseDto> {
    return this.instanceService.cancelInstance(id, user.id, user.name);
  }

  @Post(':instanceId/steps/:stepId/trigger')
  @ApiOperation({ 
    summary: 'Trigger step execution',
    description: 'Manually triggers the execution of a specific step within a workflow instance.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiParam({ name: 'stepId', description: 'Step UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Step triggered successfully',
    type: InstanceActionResponseDto 
  })
  async triggerStep(
    @Param('instanceId') instanceId: string,
    @Param('stepId') stepId: string,
    @Body() triggerDto: TriggerInstanceDto,
    @User() user: UserInfo
  ): Promise<InstanceActionResponseDto> {
    return this.instanceService.triggerStep(instanceId, stepId, triggerDto, user.id, user.name);
  }

  @Post(':instanceId/steps/:stepId/complete')
  @ApiOperation({ 
    summary: 'Complete step execution',
    description: 'Marks a step as completed and provides output data for the next step.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiParam({ name: 'stepId', description: 'Step UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Step completed successfully',
    type: InstanceActionResponseDto 
  })
  async completeStep(
    @Param('instanceId') instanceId: string,
    @Param('stepId') stepId: string,
    @Body() outputData: any,
    @User() user: UserInfo
  ): Promise<InstanceActionResponseDto> {
    return this.instanceService.completeStep(instanceId, stepId, outputData, user.id, user.name);
  }

  @Get('template/:templateId')
  @Public()
  @ApiOperation({ 
    summary: 'Get instances by template',
    description: 'Retrieves all instances created from a specific template with optional filtering.'
  })
  @ApiParam({ name: 'templateId', description: 'Template UUID' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'running', 'completed', 'failed', 'cancelled', 'paused'] })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instances retrieved successfully',
    type: InstanceListResponseDto 
  })
  async getInstancesByTemplate(
    @Param('templateId') templateId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: InstanceStatus
  ): Promise<InstanceListResponseDto> {
    return this.instanceService.listInstances(
      page || 1,
      limit || 20,
      status,
      templateId
    );
  }

  @Get('user/:userId')
  @ApiOperation({ 
    summary: 'Get instances by user',
    description: 'Retrieves all instances assigned to a specific user with optional filtering.'
  })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page' })
  @ApiQuery({ name: 'status', required: false, enum: ['pending', 'running', 'completed', 'failed', 'cancelled', 'paused'] })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instances retrieved successfully',
    type: InstanceListResponseDto 
  })
  async getInstancesByUser(
    @Param('userId') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: InstanceStatus
  ): Promise<InstanceListResponseDto> {
    return this.instanceService.listInstances(
      page || 1,
      limit || 20,
      status,
      undefined,
      userId
    );
  }

  // Phase 2 Enhanced Features

  @Post(':instanceId/steps/:stepId/assign')
  @Public()
  @ApiOperation({ 
    summary: 'Assign step to user',
    description: 'Assigns a specific step to a user for manual execution.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiParam({ name: 'stepId', description: 'Step UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Step assigned successfully' 
  })
  async assignStep(
    @Param('instanceId') instanceId: string,
    @Param('stepId') stepId: string,
    @Body() body: { assignedTo: string; role: string },
    @User() user?: UserInfo
  ): Promise<InstanceActionResponseDto> {
    const userId = user?.id || 'test-user';
    const userName = user?.name || 'Test User';
    return this.instanceService.assignStep(instanceId, stepId, body.assignedTo, body.role, userId, userName);
  }

  @Delete(':id')
  @ApiOperation({ 
    summary: 'Delete instance',
    description: 'Permanently deletes a workflow instance and all its associated data.'
  })
  @ApiParam({ name: 'id', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instance deleted successfully' 
  })
  async deleteInstance(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<{ message: string }> {
    return this.instanceService.deleteInstance(id, user.id, user.name);
  }
} 