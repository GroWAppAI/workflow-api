import { ApiProperty } from '@nestjs/swagger';
import { 
  IsString, 
  IsArray, 
  IsOptional, 
  IsObject, 
  IsBoolean, 
  IsNumber, 
  IsUUID, 
  IsEnum,
  IsNotEmpty,
  MinLength,
  MaxLength,
  ArrayMinSize,
  ArrayMaxSize,
  Min,
  Max,
  Matches,
  ValidateNested
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { Stage, WorkflowTemplate, ProjectWorkflowMap, N8nWorkflow } from './base.dto';

export class CreateWorkflowRequest {
  @ApiProperty({ description: 'Project identifier', example: 'my-ecommerce-app' })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(100)
  @Matches(/^[a-zA-Z0-9-_]+$/, { message: 'Project ID must contain only alphanumeric characters, hyphens, and underscores' })
  projectId!: string;

  @ApiProperty({ description: 'Type of project', example: 'web-app', enum: ['web-app', 'microservice', 'mobile-app', 'template-management', 'software-development'] })
  @IsString()
  @IsNotEmpty()
  @IsEnum(['web-app', 'microservice', 'mobile-app', 'template-management', 'software-development'], { 
    message: 'Project type must be one of: web-app, microservice, mobile-app, template-management, software-development' 
  })
  projectType!: string;

  @ApiProperty({ description: 'Workflow category', example: 'dev-workflow-on-project' })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9-_]+$/, { message: 'Category must contain only alphanumeric characters, hyphens, and underscores' })
  category!: string;

  @ApiProperty({ type: [String], description: 'Required roles for workflow execution', example: ['developer', 'manager'] })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one role is required' })
  @ArrayMaxSize(10, { message: 'Maximum 10 roles allowed' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MinLength(2, { each: true })
  @MaxLength(30, { each: true })
  roles!: string[];

  @ApiProperty({ type: [String], required: false, description: 'Supported device types', example: ['mobile', 'desktop'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5, { message: 'Maximum 5 device types allowed' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  deviceTypes?: string[];

  @ApiProperty({ required: false, description: 'Additional metadata for the workflow' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @ApiProperty({ type: [String], required: false, description: 'Pre-assigned roles', example: ['admin'] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5, { message: 'Maximum 5 assigned roles allowed' })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  assignedRoles?: string[];
}

export class ActivateWorkflowRequest {
  @ApiProperty()
  @IsString()
  workflowId!: string;

  @ApiProperty()
  @IsBoolean()
  active!: boolean;
}

export class RunWorkflowRequest {
  @ApiProperty({ 
    description: 'UUID of workflow mapping or n8n workflow ID', 
    example: '123e4567-e89b-42d3-a456-556642440000'
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(50)
  workflowInstanceId!: string;

  @ApiProperty({ 
    required: false, 
    description: 'Input data for workflow execution',
    example: { userId: 123, amount: 1000 }
  })
  @IsOptional()
  @IsObject()
  inputs?: Record<string, any>;
}

export class ApprovalRequest {
  @ApiProperty()
  @IsUUID()
  mapId!: string;

  @ApiProperty()
  @IsString()
  stageId!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  requiredRoles!: string[];

  @ApiProperty()
  @IsOptional()
  @IsObject()
  context?: Record<string, any>;
}

export class ApprovalDecisionRequest {
  @ApiProperty()
  @IsString()
  approvalToken!: string;

  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsEnum(['approved', 'rejected'])
  decision!: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  notes?: string;
}

export class ExecutionCallback {
  @ApiProperty()
  @IsString()
  workflowId!: string;

  @ApiProperty()
  @IsNumber()
  executionId!: number;

  @ApiProperty()
  @IsString()
  status!: string;

  @ApiProperty()
  @IsString()
  projectId!: string;

  @ApiProperty()
  @IsString()
  category!: string;
}

export class DeployRequest {
  @ApiProperty()
  @IsUUID()
  mapId!: string;

  @ApiProperty()
  @IsString()
  projectId!: string;

  @ApiProperty()
  @IsString()
  stageId!: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  releaseId?: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  deviceGroup!: string[];

  @ApiProperty()
  @IsString()
  policy!: string;

  @ApiProperty()
  @IsObject()
  options!: Record<string, any>;
}

export class DiffWorkflowRequest {
  @ApiProperty()
  @IsUUID()
  mapA!: string;

  @ApiProperty()
  @IsUUID()
  mapB!: string;
}

export class UpgradeWorkflowRequest {
  @ApiProperty()
  @IsString()
  projectId!: string;

  @ApiProperty()
  @IsString()
  category!: string;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsNumber()
  targetTemplateVersion?: number;

  @ApiProperty({ default: false })
  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;
} 