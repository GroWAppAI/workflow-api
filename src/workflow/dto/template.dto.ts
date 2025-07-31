import { IsNotEmpty, IsString, IsOptional, IsArray, IsBoolean, IsEnum, ValidateNested, IsUrl, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { WorkflowStep, TemplateMetadata } from '../entities/template.entity';

export class CreateWorkflowStepDto {
  @ApiProperty({ description: 'Step name' })
  @IsNotEmpty()
  @IsString()
  name!: string;

  @ApiPropertyOptional({ description: 'Step description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Required role for this step' })
  @IsNotEmpty()
  @IsString()
  role!: string;

  @ApiPropertyOptional({ description: 'Webhook trigger URL' })
  @IsOptional()
  @IsUrl()
  triggerUrl?: string;

  @ApiPropertyOptional({ description: 'Step condition logic' })
  @IsOptional()
  @IsString()
  condition?: string;

  @ApiProperty({ description: 'Step execution order' })
  @IsInt()
  @Min(0)
  order!: number;

  @ApiPropertyOptional({ description: 'Device type for this step' })
  @IsOptional()
  @IsString()
  deviceType?: string;

  @ApiProperty({ description: 'Whether this step is required', default: true })
  @IsBoolean()
  isRequired: boolean = true;
}

export class CreateTemplateMetadataDto {
  @ApiProperty({ description: 'Template version' })
  @IsNotEmpty()
  @IsString()
  version!: string;

  @ApiProperty({ description: 'Template author' })
  @IsNotEmpty()
  @IsString()
  author!: string;

  @ApiPropertyOptional({ description: 'Template tags' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ description: 'Supported device types' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  deviceTypes?: string[];

  @ApiPropertyOptional({ description: 'Estimated duration in minutes' })
  @IsOptional()
  @IsInt()
  @Min(1)
  estimatedDuration?: number;

  @ApiProperty({ description: 'Template complexity level' })
  @IsEnum(['low', 'medium', 'high'])
  complexity!: 'low' | 'medium' | 'high';
}

export class CreateTemplateDto {
  @ApiProperty({ description: 'Template name' })
  @IsNotEmpty()
  @IsString()
  name!: string;

  @ApiPropertyOptional({ description: 'Template description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Primary device type for this template' })
  @IsNotEmpty()
  @IsString()
  deviceType!: string;

  @ApiProperty({ description: 'Workflow steps', type: [CreateWorkflowStepDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWorkflowStepDto)
  steps!: CreateWorkflowStepDto[];

  @ApiPropertyOptional({ description: 'Template metadata', type: CreateTemplateMetadataDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateTemplateMetadataDto)
  metadata?: CreateTemplateMetadataDto;
}

export class UpdateTemplateDto {
  @ApiPropertyOptional({ description: 'Template name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ description: 'Template description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'Primary device type for this template' })
  @IsOptional()
  @IsString()
  deviceType?: string;

  @ApiPropertyOptional({ description: 'Workflow steps', type: [CreateWorkflowStepDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWorkflowStepDto)
  steps?: CreateWorkflowStepDto[];

  @ApiPropertyOptional({ description: 'Template metadata', type: CreateTemplateMetadataDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateTemplateMetadataDto)
  metadata?: CreateTemplateMetadataDto;

  @ApiPropertyOptional({ description: 'Whether template is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class TemplateResponseDto {
  @ApiProperty({ description: 'Template ID' })
  id!: string;

  @ApiProperty({ description: 'Template name' })
  name!: string;

  @ApiProperty({ description: 'Template description' })
  description!: string;

  @ApiProperty({ description: 'Primary device type' })
  deviceType!: string;

  @ApiProperty({ description: 'Workflow steps' })
  steps!: WorkflowStep[];

  @ApiProperty({ description: 'Template metadata' })
  metadata!: TemplateMetadata;

  @ApiProperty({ description: 'Whether template is active' })
  isActive!: boolean;

  @ApiProperty({ description: 'Number of steps' })
  stepsCount!: number;

  @ApiProperty({ description: 'Whether template is valid' })
  isValid!: boolean;

  @ApiProperty({ description: 'Created by user' })
  createdBy!: string;

  @ApiProperty({ description: 'Last updated by user' })
  updatedBy!: string;

  @ApiProperty({ description: 'Creation date' })
  createdAt!: Date;

  @ApiProperty({ description: 'Last update date' })
  updatedAt!: Date;
}

export class TemplateListResponseDto {
  @ApiProperty({ description: 'List of templates', type: [TemplateResponseDto] })
  templates!: TemplateResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;

  @ApiProperty({ description: 'Page number' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;
}

export class ValidateTemplateDto {
  @ApiProperty({ description: 'Workflow steps to validate', type: [CreateWorkflowStepDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateWorkflowStepDto)
  steps!: CreateWorkflowStepDto[];
}

export class ValidationResultDto {
  @ApiProperty({ description: 'Whether validation passed' })
  isValid!: boolean;

  @ApiProperty({ description: 'Validation errors', type: [String] })
  errors!: string[];

  @ApiProperty({ description: 'Validation warnings', type: [String] })
  warnings!: string[];

  @ApiProperty({ description: 'Number of valid steps' })
  validStepsCount!: number;

  @ApiProperty({ description: 'Total number of steps' })
  totalStepsCount!: number;
} 