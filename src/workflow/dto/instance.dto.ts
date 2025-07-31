import { IsNotEmpty, IsString, IsOptional, IsUUID, IsEnum, IsObject, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InstanceStatus, InstanceContext, ExecutionStats } from '../entities/workflow-instance.entity';
import { StepStatus } from '../entities/instance-step.entity';

export class CreateInstanceContextDto {
  @ApiPropertyOptional({ description: 'Project ID for this instance' })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiPropertyOptional({ description: 'Project name for this instance' })
  @IsOptional()
  @IsString()
  projectName?: string;

  @ApiProperty({ description: 'User who initiated this instance' })
  @IsNotEmpty()
  @IsString()
  initiatedBy!: string;

  @ApiProperty({ description: 'Instance priority level' })
  @IsEnum(['low', 'medium', 'high', 'critical'])
  priority!: 'low' | 'medium' | 'high' | 'critical';

  @ApiProperty({ description: 'Target environment' })
  @IsEnum(['development', 'staging', 'production'])
  environment!: 'development' | 'staging' | 'production';

  @ApiPropertyOptional({ description: 'Additional metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class CreateInstanceDto {
  @ApiProperty({ description: 'Instance name' })
  @IsNotEmpty()
  @IsString()
  name!: string;

  @ApiProperty({ description: 'Template ID to create instance from' })
  @IsNotEmpty()
  @IsUUID()
  templateId!: string;

  @ApiProperty({ description: 'Instance context', type: CreateInstanceContextDto })
  @ValidateNested()
  @Type(() => CreateInstanceContextDto)
  context!: CreateInstanceContextDto;

  @ApiPropertyOptional({ description: 'Initial variables for the instance' })
  @IsOptional()
  @IsObject()
  variables?: Record<string, any>;

  @ApiPropertyOptional({ description: 'User to assign this instance to' })
  @IsOptional()
  @IsString()
  assignedTo?: string;
}

export class UpdateInstanceDto {
  @ApiPropertyOptional({ description: 'Instance name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Instance status' })
  @IsOptional()
  @IsEnum(['pending', 'running', 'completed', 'failed', 'cancelled', 'paused'])
  status?: InstanceStatus;

  @ApiPropertyOptional({ description: 'Instance variables' })
  @IsOptional()
  @IsObject()
  variables?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Error message for failed instances' })
  @IsOptional()
  @IsString()
  errorMessage?: string;

  @ApiPropertyOptional({ description: 'User assigned to this instance' })
  @IsOptional()
  @IsString()
  assignedTo?: string;
}

export class InstanceStepResponseDto {
  @ApiProperty({ description: 'Step ID' })
  id!: string;

  @ApiProperty({ description: 'Step name' })
  name!: string;

  @ApiProperty({ description: 'Step description' })
  description!: string;

  @ApiProperty({ description: 'Step status' })
  status!: StepStatus;

  @ApiProperty({ description: 'Step execution order' })
  order!: number;

  @ApiProperty({ description: 'Required role' })
  role!: string;

  @ApiProperty({ description: 'Trigger URL' })
  triggerUrl!: string;

  @ApiProperty({ description: 'Step execution details' })
  execution!: any;

  @ApiPropertyOptional({ description: 'Step assignment details' })
  assignment?: any;

  @ApiPropertyOptional({ description: 'Step input data' })
  inputData?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Step output data' })
  outputData?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Step notes' })
  notes?: string;

  @ApiProperty({ description: 'Creation date' })
  createdAt!: Date;

  @ApiProperty({ description: 'Last update date' })
  updatedAt!: Date;

  @ApiPropertyOptional({ description: 'Step start time' })
  startedAt?: Date;

  @ApiPropertyOptional({ description: 'Step completion time' })
  completedAt?: Date;

  // Computed properties
  @ApiProperty({ description: 'Whether step is completed' })
  isCompleted!: boolean;

  @ApiProperty({ description: 'Whether step has failed' })
  isFailed!: boolean;

  @ApiProperty({ description: 'Whether step is running' })
  isRunning!: boolean;

  @ApiProperty({ description: 'Whether step can be retried' })
  canBeRetried!: boolean;

  @ApiProperty({ description: 'Step duration in milliseconds' })
  duration!: number;
}

export class InstanceResponseDto {
  @ApiProperty({ description: 'Instance ID' })
  id!: string;

  @ApiProperty({ description: 'Instance name' })
  name!: string;

  @ApiProperty({ description: 'Instance status' })
  status!: InstanceStatus;

  @ApiProperty({ description: 'Instance context' })
  context!: InstanceContext;

  @ApiPropertyOptional({ description: 'Execution statistics' })
  executionStats?: ExecutionStats;

  @ApiPropertyOptional({ description: 'Error message' })
  errorMessage?: string;

  @ApiPropertyOptional({ description: 'Instance variables' })
  variables?: Record<string, any>;

  @ApiProperty({ description: 'Template information' })
  template!: {
    id: string;
    name: string;
    deviceType: string;
    stepsCount: number;
  };

  @ApiProperty({ description: 'Created by user' })
  createdBy!: string;

  @ApiPropertyOptional({ description: 'Assigned to user' })
  assignedTo?: string;

  @ApiProperty({ description: 'Creation date' })
  createdAt!: Date;

  @ApiProperty({ description: 'Last update date' })
  updatedAt!: Date;

  @ApiPropertyOptional({ description: 'Instance start time' })
  startedAt?: Date;

  @ApiPropertyOptional({ description: 'Instance completion time' })
  completedAt?: Date;

  @ApiProperty({ description: 'Instance steps', type: [InstanceStepResponseDto] })
  steps!: InstanceStepResponseDto[];

  // Computed properties
  @ApiProperty({ description: 'Progress percentage' })
  progressPercentage!: number;

  @ApiProperty({ description: 'Whether instance is running' })
  isRunning!: boolean;

  @ApiProperty({ description: 'Whether instance is completed' })
  isCompleted!: boolean;

  @ApiProperty({ description: 'Whether instance has failed' })
  isFailed!: boolean;

  @ApiProperty({ description: 'Whether instance can be cancelled' })
  canBeCancelled!: boolean;

  @ApiProperty({ description: 'Instance duration in milliseconds' })
  duration!: number;
}

export class InstanceListResponseDto {
  @ApiProperty({ description: 'List of instances', type: [InstanceResponseDto] })
  instances!: InstanceResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;

  @ApiProperty({ description: 'Page number' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;
}

export class TriggerInstanceDto {
  @ApiPropertyOptional({ description: 'Input data for the trigger' })
  @IsOptional()
  @IsObject()
  inputData?: Record<string, any>;

  @ApiPropertyOptional({ description: 'User triggering the instance' })
  @IsOptional()
  @IsString()
  triggeredBy?: string;

  @ApiPropertyOptional({ description: 'Trigger notes' })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class InstanceActionResponseDto {
  @ApiProperty({ description: 'Whether action was successful' })
  success!: boolean;

  @ApiProperty({ description: 'Action message' })
  message!: string;

  @ApiProperty({ description: 'Updated instance', type: InstanceResponseDto })
  instance!: InstanceResponseDto;
} 