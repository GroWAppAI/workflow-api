import { Controller, Get, Post, Body, Param, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { User } from '../../auth/user.decorator';
import { UserInfo } from '../../auth/user-info.interface';
import { VersionApprovalService } from '../services/version-approval.service';
import { 
  CreateApprovalDto, 
  ApproveVersionDto, 
  RejectVersionDto, 
  VersionApprovalResponseDto, 
  VersionApprovalListResponseDto 
} from '../dto/version-approval.dto';

@Controller('approvals')
@ApiTags('Version Approvals')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class VersionApprovalController {
  constructor(private readonly versionApprovalService: VersionApprovalService) {}

  @Get('pending')
  @ApiOperation({ 
    summary: 'List pending approvals',
    description: 'Retrieves all pending version approvals for the current user'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'List of pending approvals',
    type: VersionApprovalListResponseDto 
  })
  async getPendingApprovals(@User() user: UserInfo): Promise<VersionApprovalListResponseDto> {
    const approvals = await this.versionApprovalService.getPendingApprovals(user.id);
    return {
      approvals,
      total: approvals.length
    };
  }

  @Post()
  @ApiOperation({ 
    summary: 'Create approval request',
    description: 'Creates a new version approval request for a project'
  })
  @ApiBody({ type: CreateApprovalDto })
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Approval request created successfully',
    type: VersionApprovalResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid approval data or approval already exists' 
  })
  async createApprovalRequest(
    @Body() createApprovalDto: CreateApprovalDto,
    @User() user: UserInfo
  ): Promise<VersionApprovalResponseDto> {
    return this.versionApprovalService.createApprovalRequest(createApprovalDto);
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get approval details',
    description: 'Retrieves detailed information about a specific version approval'
  })
  @ApiParam({ name: 'id', description: 'Approval ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Approval details',
    type: VersionApprovalResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Approval not found' 
  })
  async getApprovalDetails(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<VersionApprovalResponseDto> {
    return this.versionApprovalService.getApprovalDetails(id);
  }

  @Post(':id/approve')
  @ApiOperation({ 
    summary: 'Approve version',
    description: 'Approves a version with the specified role and comments'
  })
  @ApiParam({ name: 'id', description: 'Approval ID' })
  @ApiBody({ type: ApproveVersionDto })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Version approved successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Approval not found' 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid approval data or user already approved' 
  })
  async approveVersion(
    @Param('id') id: string,
    @Body() approveVersionDto: ApproveVersionDto,
    @User() user: UserInfo
  ): Promise<{ message: string }> {
    await this.versionApprovalService.approveVersion(id, user.id, approveVersionDto.role, approveVersionDto);
    return { message: 'Version approved successfully' };
  }

  @Post(':id/reject')
  @ApiOperation({ 
    summary: 'Reject version',
    description: 'Rejects a version with the specified role and reason'
  })
  @ApiParam({ name: 'id', description: 'Approval ID' })
  @ApiBody({ type: RejectVersionDto })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Version rejected successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Approval not found' 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid rejection data' 
  })
  async rejectVersion(
    @Param('id') id: string,
    @Body() rejectVersionDto: RejectVersionDto,
    @User() user: UserInfo
  ): Promise<{ message: string }> {
    await this.versionApprovalService.rejectVersion(id, user.id, rejectVersionDto.role, rejectVersionDto);
    return { message: 'Version rejected successfully' };
  }

  @Post(':id/cancel')
  @ApiOperation({ 
    summary: 'Cancel approval request',
    description: 'Cancels an approval request (only creator can cancel)'
  })
  @ApiParam({ name: 'id', description: 'Approval ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Approval request cancelled successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Approval not found' 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Only creator can cancel approval request' 
  })
  async cancelApproval(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<{ message: string }> {
    await this.versionApprovalService.cancelApproval(id, user.id);
    return { message: 'Approval request cancelled successfully' };
  }

  @Get('project/:projectId')
  @ApiOperation({ 
    summary: 'Get project approvals',
    description: 'Retrieves all approvals for a specific project'
  })
  @ApiParam({ name: 'projectId', description: 'Project ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'List of project approvals',
    type: [VersionApprovalResponseDto] 
  })
  async getProjectApprovals(
    @Param('projectId') projectId: string,
    @User() user: UserInfo
  ): Promise<VersionApprovalResponseDto[]> {
    return this.versionApprovalService.getProjectApprovals(projectId);
  }
} 