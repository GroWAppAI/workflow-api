import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsObject, IsBoolean, IsNumber, IsArray, IsOptional } from 'class-validator';
import { Stage, WorkflowTemplate, ProjectWorkflowMap, N8nWorkflow } from './base.dto';

export class PreviewWorkflowResponse {
  @ApiProperty()
  template!: WorkflowTemplate;

  @ApiProperty({ type: [Stage] })
  @IsArray()
  appliedStages!: Stage[];

  @ApiProperty()
  @IsObject()
  n8nPayload!: Record<string, any>;
}

export class CreateWorkflowResponse {
  @ApiProperty()
  @IsString()
  n8nWorkflowId!: string;

  @ApiProperty()
  mapping!: ProjectWorkflowMap;

  @ApiProperty({ type: [Stage] })
  @IsArray()
  appliedStages!: Stage[];
}

export class N8nExecutionStopResponse {
  @ApiProperty()
  @IsNumber()
  id!: number;

  @ApiProperty()
  @IsString()
  status!: string;

  @ApiProperty()
  @IsBoolean()
  stopped!: boolean;
}

export class EmbedUrlResponse {
  @ApiProperty({ format: 'uri' })
  @IsString()
  embedUrl!: string;

  @ApiProperty({ description: 'Epoch seconds expiry' })
  @IsNumber()
  expires!: number;
}

export class ApprovalRequestResponse {
  @ApiProperty()
  @IsString()
  approvalToken!: string;

  @ApiProperty({ description: 'Absolute or relative URL to n8n webhook that resumes workflow' })
  @IsString()
  webhookUrl!: string;
}

export class ApprovalDecisionResponse {
  @ApiProperty({ enum: ['approved', 'rejected'] })
  @IsString()
  status!: string;

  @ApiProperty()
  @IsString()
  decidedBy!: string;

  @ApiProperty()
  @IsString()
  decidedAt!: string;
}

export class CallbackAck {
  @ApiProperty({ default: true })
  @IsBoolean()
  ok!: boolean;
}

export class DeployAcceptedResponse {
  @ApiProperty()
  @IsString()
  deploymentId!: string;

  @ApiProperty({ default: true })
  @IsBoolean()
  accepted!: boolean;
}

export class DiffWorkflowResponse {
  @ApiProperty()
  @IsString()
  nameA!: string;

  @ApiProperty()
  @IsString()
  nameB!: string;

  @ApiProperty()
  @IsNumber()
  nodeCountA!: number;

  @ApiProperty()
  @IsNumber()
  nodeCountB!: number;

  @ApiProperty({ type: [Object] })
  @IsArray()
  addedNodes!: Record<string, any>[];

  @ApiProperty({ type: [Object] })
  @IsArray()
  removedNodes!: Record<string, any>[];

  @ApiProperty({ type: [Object] })
  @IsArray()
  changedNodes!: Record<string, any>[];
}

export class UpgradeWorkflowResponse {
  @ApiProperty()
  @IsNumber()
  fromVersion!: number;

  @ApiProperty()
  @IsNumber()
  toVersion!: number;

  @ApiProperty({ nullable: true })
  @IsOptional()
  @IsString()
  createdMapId?: string;

  @ApiProperty()
  previewDiff!: DiffWorkflowResponse;
}

// Monitoring DTOs
export class SystemHealthDto {
  @ApiProperty({ enum: ['healthy', 'warning', 'critical'] })
  @IsString()
  status!: string;

  @ApiProperty()
  @IsNumber()
  uptime!: number;

  @ApiProperty()
  @IsNumber()
  memoryUsage!: number;

  @ApiProperty()
  @IsNumber()
  cpuUsage!: number;

  @ApiProperty()
  @IsNumber()
  databaseConnections!: number;

  @ApiProperty()
  @IsNumber()
  activeConnections!: number;

  @ApiProperty()
  lastHealthCheck!: Date;

  @ApiProperty({ type: [Object] })
  @IsArray()
  issues!: any[];
}

export class PerformanceMetricsDto {
  @ApiProperty()
  @IsNumber()
  averageExecutionTime!: number;

  @ApiProperty()
  @IsNumber()
  successRate!: number;

  @ApiProperty()
  @IsNumber()
  errorRate!: number;

  @ApiProperty()
  @IsNumber()
  throughput!: number;

  @ApiProperty()
  @IsNumber()
  responseTime!: number;

  @ApiProperty()
  @IsNumber()
  queueSize!: number;

  @ApiProperty()
  @IsNumber()
  activeWorkers!: number;
}

export class ActivityItemDto {
  @ApiProperty()
  @IsString()
  id!: string;

  @ApiProperty({ enum: ['workflow_started', 'workflow_completed', 'workflow_failed', 'template_created', 'user_login', 'system_alert'] })
  @IsString()
  type!: string;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty()
  @IsString()
  description!: string;

  @ApiProperty()
  timestamp!: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  userName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class AlertDto {
  @ApiProperty()
  @IsString()
  id!: string;

  @ApiProperty({ enum: ['info', 'warning', 'error', 'critical'] })
  @IsString()
  severity!: string;

  @ApiProperty()
  @IsString()
  title!: string;

  @ApiProperty()
  @IsString()
  message!: string;

  @ApiProperty()
  timestamp!: Date;

  @ApiProperty()
  @IsBoolean()
  acknowledged!: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  acknowledgedBy?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  acknowledgedAt?: Date;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class DashboardMetricsDto {
  @ApiProperty()
  @IsNumber()
  totalInstances!: number;

  @ApiProperty()
  @IsNumber()
  activeInstances!: number;

  @ApiProperty()
  @IsNumber()
  completedInstances!: number;

  @ApiProperty()
  @IsNumber()
  failedInstances!: number;

  @ApiProperty()
  @IsNumber()
  totalTemplates!: number;

  @ApiProperty()
  @IsNumber()
  activeTemplates!: number;

  @ApiProperty()
  @IsNumber()
  totalProjects!: number;

  @ApiProperty()
  @IsNumber()
  activeProjects!: number;

  @ApiProperty()
  systemHealth!: SystemHealthDto;

  @ApiProperty()
  performanceMetrics!: PerformanceMetricsDto;

  @ApiProperty({ type: [ActivityItemDto] })
  @IsArray()
  recentActivity!: ActivityItemDto[];

  @ApiProperty({ type: [AlertDto] })
  @IsArray()
  alerts!: AlertDto[];
}

export class ProjectMetricsDto {
  @ApiProperty()
  @IsString()
  projectId!: string;

  @ApiProperty()
  @IsString()
  projectName!: string;

  @ApiProperty()
  @IsNumber()
  totalWorkflows!: number;

  @ApiProperty()
  @IsNumber()
  activeWorkflows!: number;

  @ApiProperty()
  @IsNumber()
  completedWorkflows!: number;

  @ApiProperty()
  @IsNumber()
  failedWorkflows!: number;

  @ApiProperty()
  @IsNumber()
  averageExecutionTime!: number;

  @ApiProperty()
  @IsNumber()
  successRate!: number;

  @ApiProperty()
  lastActivity!: Date;

  @ApiProperty()
  @IsNumber()
  teamSize!: number;

  @ApiProperty()
  @IsNumber()
  templates!: number;
} 