import { IsOptional, IsString, IsEnum, IsDateString, IsInt, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ActionType, LogContext, LogDetails } from '../entities/audit-log.entity';

export class AuditLogQueryDto {
  @ApiPropertyOptional({ description: 'Filter by action type' })
  @IsOptional()
  @IsEnum([
    'template_created', 'template_updated', 'template_deleted', 'template_activated', 'template_deactivated',
    'instance_created', 'instance_started', 'instance_completed', 'instance_failed', 'instance_cancelled',
    'step_started', 'step_completed', 'step_failed', 'step_skipped', 'step_assigned',
    'user_login', 'user_logout', 'role_assigned', 'role_removed',
    'webhook_triggered', 'webhook_failed', 'validation_performed',
    'system_error', 'system_warning', 'system_info'
  ])
  action?: ActionType;

  @ApiPropertyOptional({ description: 'Filter by user ID' })
  @IsOptional()
  @IsString()
  userId?: string;

  @ApiPropertyOptional({ description: 'Filter by template ID' })
  @IsOptional()
  @IsString()
  templateId?: string;

  @ApiPropertyOptional({ description: 'Filter by instance ID' })
  @IsOptional()
  @IsString()
  instanceId?: string;

  @ApiPropertyOptional({ description: 'Filter by project ID' })
  @IsOptional()
  @IsString()
  projectId?: string;

  @ApiPropertyOptional({ description: 'Filter by severity level' })
  @IsOptional()
  @IsEnum(['info', 'warning', 'error', 'success'])
  severity?: 'info' | 'warning' | 'error' | 'success';

  @ApiPropertyOptional({ description: 'Filter from date (ISO string)' })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({ description: 'Filter to date (ISO string)' })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({ description: 'Search in description' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Page number', default: 1 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', default: 50 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 50;

  @ApiPropertyOptional({ description: 'Sort field', default: 'createdAt' })
  @IsOptional()
  @IsString()
  sortBy?: string = 'createdAt';

  @ApiPropertyOptional({ description: 'Sort direction', default: 'desc' })
  @IsOptional()
  @IsEnum(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc' = 'desc';
}

export class AuditLogResponseDto {
  @ApiProperty({ description: 'Log ID' })
  id!: string;

  @ApiProperty({ description: 'Action type' })
  action!: ActionType;

  @ApiProperty({ description: 'Log description' })
  description!: string;

  @ApiProperty({ description: 'Log context' })
  context!: LogContext;

  @ApiProperty({ description: 'Log details' })
  details!: LogDetails;

  @ApiProperty({ description: 'User ID' })
  userId!: string;

  @ApiProperty({ description: 'User name' })
  userName!: string;

  @ApiProperty({ description: 'User role' })
  userRole!: string;

  @ApiProperty({ description: 'IP address' })
  ipAddress!: string;

  @ApiProperty({ description: 'User agent' })
  userAgent!: string;

  @ApiProperty({ description: 'Session ID' })
  sessionId!: string;

  @ApiProperty({ description: 'Log severity' })
  severity!: 'info' | 'warning' | 'error' | 'success';

  @ApiProperty({ description: 'Creation date' })
  createdAt!: Date;

  // Computed properties
  @ApiProperty({ description: 'Whether this is an error log' })
  isError!: boolean;

  @ApiProperty({ description: 'Whether this is a warning log' })
  isWarning!: boolean;

  @ApiProperty({ description: 'Whether this is a success log' })
  isSuccess!: boolean;

  @ApiProperty({ description: 'Formatted log message' })
  formattedMessage!: string;
}

export class AuditLogListResponseDto {
  @ApiProperty({ description: 'List of audit logs', type: [AuditLogResponseDto] })
  logs!: AuditLogResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;

  @ApiProperty({ description: 'Page number' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;

  @ApiProperty({ description: 'Filter summary' })
  filterSummary!: {
    totalErrors: number;
    totalWarnings: number;
    totalSuccess: number;
    totalInfo: number;
    uniqueUsers: number;
    dateRange: {
      from: Date;
      to: Date;
    };
  };
}

export class WebhookValidationDto {
  @ApiProperty({ description: 'Webhook URL to validate' })
  @IsString()
  url!: string;

  @ApiPropertyOptional({ description: 'HTTP method to use', default: 'POST' })
  @IsOptional()
  @IsEnum(['GET', 'POST', 'PUT', 'HEAD'])
  method?: 'GET' | 'POST' | 'PUT' | 'HEAD' = 'POST';

  @ApiPropertyOptional({ description: 'Request headers' })
  @IsOptional()
  headers?: Record<string, string>;

  @ApiPropertyOptional({ description: 'Request payload for POST/PUT' })
  @IsOptional()
  payload?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Timeout in milliseconds', default: 5000 })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt()
  @Min(1000)
  @Max(30000)
  timeout?: number = 5000;
}

export class WebhookValidationResponseDto {
  @ApiProperty({ description: 'Whether validation was successful' })
  isValid!: boolean;

  @ApiProperty({ description: 'HTTP status code' })
  statusCode!: number;

  @ApiProperty({ description: 'Response time in milliseconds' })
  responseTime!: number;

  @ApiProperty({ description: 'Validation message' })
  message!: string;

  @ApiProperty({ description: 'Response headers' })
  headers!: Record<string, string>;

  @ApiProperty({ description: 'Response body (first 1000 chars)' })
  body!: string;

  @ApiProperty({ description: 'Error details if validation failed' })
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export class KeycloakRoleDto {
  @ApiProperty({ description: 'Role ID' })
  id!: string;

  @ApiProperty({ description: 'Role name' })
  name!: string;

  @ApiProperty({ description: 'Role description' })
  description!: string;

  @ApiProperty({ description: 'Whether role is composite' })
  composite!: boolean;

  @ApiProperty({ description: 'Client role flag' })
  clientRole!: boolean;

  @ApiProperty({ description: 'Container ID' })
  containerId!: string;
}

export class KeycloakRolesResponseDto {
  @ApiProperty({ description: 'List of available roles', type: [KeycloakRoleDto] })
  roles!: KeycloakRoleDto[];

  @ApiProperty({ description: 'Total number of roles' })
  total!: number;

  @ApiProperty({ description: 'Timestamp when roles were fetched' })
  fetchedAt!: Date;

  @ApiProperty({ description: 'Cache expiry time' })
  expiresAt!: Date;
} 