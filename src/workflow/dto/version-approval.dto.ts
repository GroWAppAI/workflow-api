import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, IsEnum } from 'class-validator';

export interface RequiredApproval {
  roleId: string;
  roleName: string;
  isRequired: boolean;
  order: number;
}

export interface CompletedApproval {
  roleId: string;
  roleName: string;
  userId: string;
  userName: string;
  approvedAt: Date;
  comments?: string;
}

export enum ApprovalStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

export class CreateApprovalDto {
  @ApiProperty({ description: 'Project ID', example: 'project-123' })
  @IsString()
  projectId!: string;

  @ApiProperty({ description: 'Version', example: '1.0.0' })
  @IsString()
  version!: string;

  @ApiProperty({ description: 'Device type ID', example: 'ios-mobile' })
  @IsString()
  deviceTypeId!: string;

  @ApiProperty({ description: 'Required approvals', type: 'array' })
  @IsArray()
  @IsOptional()
  requiredApprovals?: RequiredApproval[];
}

export class ApproveVersionDto {
  @ApiProperty({ description: 'User role', example: 'senior-developer' })
  @IsString()
  role!: string;

  @ApiProperty({ description: 'Approval comments', example: 'Looks good to me' })
  @IsString()
  @IsOptional()
  comments?: string;
}

export class RejectVersionDto {
  @ApiProperty({ description: 'User role', example: 'senior-developer' })
  @IsString()
  role!: string;

  @ApiProperty({ description: 'Rejection reason', example: 'Security concerns' })
  @IsString()
  reason!: string;
}

export class VersionApprovalResponseDto {
  @ApiProperty({ description: 'Approval ID' })
  id!: string;

  @ApiProperty({ description: 'Project ID' })
  projectId!: string;

  @ApiProperty({ description: 'Version' })
  version!: string;

  @ApiProperty({ description: 'Device type ID' })
  deviceTypeId!: string;

  @ApiProperty({ description: 'Approval status', enum: ApprovalStatus })
  approvalStatus!: ApprovalStatus;

  @ApiProperty({ description: 'Required approvals' })
  requiredApprovals?: RequiredApproval[];

  @ApiProperty({ description: 'Completed approvals' })
  completedApprovals?: CompletedApproval[];

  @ApiProperty({ description: 'Created by user' })
  createdBy!: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt!: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt!: string;
}

export class VersionApprovalListResponseDto {
  @ApiProperty({ description: 'List of version approvals', type: [VersionApprovalResponseDto] })
  approvals!: VersionApprovalResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;
} 