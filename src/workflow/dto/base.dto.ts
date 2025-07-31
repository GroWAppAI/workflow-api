import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsEnum, IsArray, IsOptional, IsObject, IsBoolean, IsNumber, IsDateString } from 'class-validator';

export class Stage {
  @ApiProperty()
  @IsString()
  id!: string;

  @ApiProperty({ enum: ['intake', 'approval', 'agent_action', 'notify'] })
  @IsEnum(['intake', 'approval', 'agent_action', 'notify'])
  type!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  roles!: string[];

  @ApiProperty()
  @IsString()
  action!: string;

  @ApiProperty()
  @IsString()
  target!: string;

  @ApiProperty()
  @IsString()
  message!: string;

  @ApiProperty()
  @IsNumber()
  timeoutHours!: number;

  @ApiProperty()
  @IsObject()
  when!: Record<string, any>;
}

export class TemplateDef {
  @ApiProperty()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ type: [Stage] })
  @IsArray()
  stages!: Stage[];
}

export class WorkflowTemplate {
  @ApiProperty()
  @IsUUID()
  id!: string;

  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty()
  @IsString()
  projectType!: string;

  @ApiProperty()
  @IsString()
  category!: string;

  @ApiProperty()
  @IsNumber()
  version!: number;

  @ApiProperty()
  @IsBoolean()
  active!: boolean;

  @ApiProperty()
  templateDef!: TemplateDef;

  @ApiProperty()
  @IsDateString()
  createdAt!: string;

  @ApiProperty()
  @IsString()
  createdBy!: string;
}

export class ProjectWorkflowMap {
  @ApiProperty()
  @IsUUID()
  id!: string;

  @ApiProperty()
  @IsString()
  projectId!: string;

  @ApiProperty()
  @IsString()
  category!: string;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsUUID()
  templateId?: string;

  @ApiProperty()
  @IsNumber()
  templateVersion!: number;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsString()
  n8nWorkflowId!: string | null;

  @ApiProperty()
  @IsNumber()
  version!: number;

  @ApiProperty({ enum: ['active', 'archived', 'superseded'] })
  @IsEnum(['active', 'archived', 'superseded'])
  status!: string;

  @ApiProperty()
  @IsString()
  createdBy!: string;

  @ApiProperty()
  @IsDateString()
  createdAt!: string;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsNumber()
  lastExecutionId!: number | null;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsDateString()
  lastExecutionAt?: string;

  @ApiProperty({ nullable: true, type: 'object' })
  @IsOptional()
  metadata?: Record<string, any>;

  @ApiProperty()
  @IsDateString()
  updatedAt!: string;
}

export class N8nHealth {
  @ApiProperty({ description: 'Health status of the n8n instance', example: 'ok' })
  status!: string;

  @ApiProperty({ description: 'Version of the n8n instance', example: '1.97.1' })
  version!: string;

  @ApiProperty({ description: 'N8N instance URL', example: 'https://n8n.apps.getapp.sh' })
  @IsOptional()
  n8nUrl?: string;

  @ApiProperty({ description: 'N8N instance ID (truncated)', example: '3f9c77b3...' })
  @IsOptional()
  instanceId?: string;
}

export class N8nWorkflow {
  @ApiProperty({ description: 'Unique identifier of the workflow', example: 'ZiL9JIg3s555mGuI' })
  id!: string;

  @ApiProperty({ description: 'Name of the workflow', example: 'Expense Approval' })
  name!: string;

  @ApiProperty({ description: 'Whether the workflow is active', example: true })
  active!: boolean;

  @ApiProperty({
    description: 'Array of workflow nodes',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        type: { type: 'string' },
        parameters: { type: 'object' },
        position: { type: 'array', items: { type: 'number' } }
      }
    }
  })
  nodes!: any[];

  @ApiProperty({
    description: 'Node connections configuration',
    type: 'object',
    example: {
      'Node1': {
        main: [[{ node: 'Node2', type: 'main', index: 0 }]]
      }
    }
  })
  connections!: Record<string, any>;

  @ApiProperty({
    description: 'Workflow settings',
    type: 'object',
    required: false,
    example: {
      saveExecutionProgress: true,
      saveManualExecutions: true
    }
  })
  settings?: Record<string, any>;

  @ApiProperty({
    description: 'Workflow tags',
    type: [String],
    required: false,
    example: ['approval', 'expense']
  })
  tags?: string[];

  @ApiProperty({
    description: 'Workflow creation timestamp',
    example: '2024-01-01T00:00:00.000Z'
  })
  createdAt!: string;

  @ApiProperty({
    description: 'Workflow last update timestamp',
    example: '2024-01-01T00:00:00.000Z'
  })
  updatedAt!: string;
}

export class N8nExecution {
  @ApiProperty({ description: 'Unique identifier of the execution', example: 1 })
  id!: number;

  @ApiProperty({ description: 'Whether the execution has finished', example: true })
  finished!: boolean;

  @ApiProperty({ description: 'Execution mode', example: 'manual' })
  mode!: string;

  @ApiProperty({
    description: 'ID of the execution this is retrying',
    required: false,
    example: '123'
  })
  retryOf?: string;

  @ApiProperty({
    description: 'ID of the successful retry',
    required: false,
    example: '124'
  })
  retrySuccessId?: string;

  @ApiProperty({
    description: 'Execution start timestamp',
    example: '2024-01-01T00:00:00.000Z'
  })
  startedAt!: string;

  @ApiProperty({
    description: 'Execution stop timestamp',
    required: false,
    example: '2024-01-01T00:01:00.000Z'
  })
  stoppedAt?: string;

  @ApiProperty({ description: 'ID of the workflow being executed', example: 1 })
  workflowId!: number;

  @ApiProperty({
    description: 'Workflow data at execution time',
    type: () => N8nWorkflow
  })
  workflowData!: N8nWorkflow;

  @ApiProperty({
    description: 'Execution status',
    enum: ['new', 'running', 'success', 'error', 'canceled'],
    example: 'success'
  })
  status!: 'new' | 'running' | 'success' | 'error' | 'canceled';

  @ApiProperty({
    description: 'Execution data',
    type: 'object',
    required: false,
    example: { input: { value: 1000 } }
  })
  data?: Record<string, any>;
}

export class WorkflowApproval {
  @ApiProperty()
  @IsUUID()
  id!: string;

  @ApiProperty()
  @IsUUID()
  workflowMapId!: string;

  @ApiProperty()
  @IsString()
  stageId!: string;

  @ApiProperty()
  @IsString()
  approvalToken!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  requiredRoles!: string[];

  @ApiProperty({ enum: ['pending', 'approved', 'rejected', 'expired'] })
  @IsEnum(['pending', 'approved', 'rejected', 'expired'])
  status!: string;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsString()
  decidedBy?: string;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsString()
  decisionNotes?: string;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsDateString()
  decidedAt?: string;

  @ApiProperty()
  @IsDateString()
  createdAt!: string;
} 