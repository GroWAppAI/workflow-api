import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { User } from '../../auth/user.decorator';
import { UserInfo } from '../../auth/user-info.interface';
import { RoleManagementService } from '../services/role-management.service';
import { 
  CreateRoleDto, 
  UpdateRoleDto, 
  RoleResponseDto, 
  RoleListResponseDto 
} from '../dto/role.dto';

@Controller('admin/roles')
@ApiTags('Role Management')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class RoleManagementController {
  constructor(private readonly roleManagementService: RoleManagementService) {}

  @Get()
  @ApiOperation({ 
    summary: 'List all custom roles',
    description: 'Retrieves all custom roles with their permissions and settings'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'List of custom roles',
    type: RoleListResponseDto 
  })
  async listRoles(@User() user: UserInfo): Promise<RoleListResponseDto> {
    const roles = await this.roleManagementService.listRoles();
    return {
      roles,
      total: roles.length
    };
  }

  @Post()
  @ApiOperation({ 
    summary: 'Create a new custom role',
    description: 'Creates a new custom role with specified permissions and settings'
  })
  @ApiBody({ type: CreateRoleDto })
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Role created successfully',
    type: RoleResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid role data or role already exists' 
  })
  async createRole(
    @Body() createRoleDto: CreateRoleDto,
    @User() user: UserInfo
  ): Promise<RoleResponseDto> {
    return this.roleManagementService.createRole(createRoleDto);
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get role details',
    description: 'Retrieves detailed information about a specific custom role'
  })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Role details',
    type: RoleResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Role not found' 
  })
  async getRoleById(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<RoleResponseDto> {
    return this.roleManagementService.getRoleById(id);
  }

  @Put(':id')
  @ApiOperation({ 
    summary: 'Update a custom role',
    description: 'Updates an existing custom role with new permissions and settings'
  })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiBody({ type: UpdateRoleDto })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Role updated successfully',
    type: RoleResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Role not found' 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid role data' 
  })
  async updateRole(
    @Param('id') id: string,
    @Body() updateRoleDto: UpdateRoleDto,
    @User() user: UserInfo
  ): Promise<RoleResponseDto> {
    return this.roleManagementService.updateRole(id, updateRoleDto);
  }

  @Delete(':id')
  @ApiOperation({ 
    summary: 'Delete a custom role',
    description: 'Deletes a custom role and removes it from all assignments'
  })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Role deleted successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Role not found' 
  })
  async deleteRole(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<{ message: string }> {
    await this.roleManagementService.deleteRole(id);
    return { message: 'Role deleted successfully' };
  }

  @Get('active/list')
  @ApiOperation({ 
    summary: 'List active roles',
    description: 'Retrieves all active custom roles for assignment purposes'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'List of active roles',
    type: [RoleResponseDto] 
  })
  async getActiveRoles(@User() user: UserInfo): Promise<RoleResponseDto[]> {
    return this.roleManagementService.getActiveRoles();
  }

  @Post(':id/assign/workflow/:workflowId')
  @ApiOperation({ 
    summary: 'Assign role to workflow',
    description: 'Assigns a custom role to a specific workflow for approval purposes'
  })
  @ApiParam({ name: 'id', description: 'Role ID' })
  @ApiParam({ name: 'workflowId', description: 'Workflow ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Role assigned to workflow successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Role or workflow not found' 
  })
  async assignRoleToWorkflow(
    @Param('id') roleId: string,
    @Param('workflowId') workflowId: string,
    @User() user: UserInfo
  ): Promise<{ message: string }> {
    await this.roleManagementService.assignRoleToWorkflow(roleId, workflowId);
    return { message: 'Role assigned to workflow successfully' };
  }
} 