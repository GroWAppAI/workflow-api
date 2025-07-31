import { Controller, Get, Query, Param, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { AuditService } from '../services/audit.service';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { Public } from '../../auth/public.decorator';
import { AuditLogQueryDto, AuditLogListResponseDto, AuditLogResponseDto } from '../dto/audit.dto';
import { ActionType } from '../entities/audit-log.entity';

@ApiTags('Audit Logs')
@Controller('api/logs')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Public()
  @ApiOperation({ 
    summary: 'Query audit logs',
    description: 'Retrieves audit logs with advanced filtering, searching, and pagination. Supports filtering by action type, user, template, instance, severity, and date range.'
  })
  @ApiQuery({ name: 'action', required: false, enum: [
    'template_created', 'template_updated', 'template_deleted', 'template_activated', 'template_deactivated',
    'instance_created', 'instance_started', 'instance_completed', 'instance_failed', 'instance_cancelled',
    'step_started', 'step_completed', 'step_failed', 'step_skipped', 'step_assigned',
    'user_login', 'user_logout', 'role_assigned', 'role_removed',
    'webhook_triggered', 'webhook_failed', 'validation_performed',
    'system_error', 'system_warning', 'system_info'
  ], description: 'Filter by action type' })
  @ApiQuery({ name: 'userId', required: false, description: 'Filter by user ID' })
  @ApiQuery({ name: 'templateId', required: false, description: 'Filter by template ID' })
  @ApiQuery({ name: 'instanceId', required: false, description: 'Filter by instance ID' })
  @ApiQuery({ name: 'projectId', required: false, description: 'Filter by project ID' })
  @ApiQuery({ name: 'severity', required: false, enum: ['info', 'warning', 'error', 'success'], description: 'Filter by severity level' })
  @ApiQuery({ name: 'fromDate', required: false, description: 'Filter from date (ISO string)' })
  @ApiQuery({ name: 'toDate', required: false, description: 'Filter to date (ISO string)' })
  @ApiQuery({ name: 'search', required: false, description: 'Search in description and user name' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 50, max: 100)' })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort field (default: createdAt)' })
  @ApiQuery({ name: 'sortOrder', required: false, enum: ['asc', 'desc'], description: 'Sort direction (default: desc)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Audit logs retrieved successfully',
    type: AuditLogListResponseDto 
  })
  async getLogs(@Query() queryDto: AuditLogQueryDto): Promise<AuditLogListResponseDto> {
    return this.auditService.getLogs(queryDto);
  }

  @Get('templates/:templateId')
  @ApiOperation({ 
    summary: 'Get audit logs for template',
    description: 'Retrieves all audit logs related to a specific policy template, including creation, updates, activations, and instance launches.'
  })
  @ApiParam({ name: 'templateId', description: 'Template UUID' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 50)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Template audit logs retrieved successfully',
    type: AuditLogListResponseDto 
  })
  async getTemplateAuditLogs(
    @Param('templateId') templateId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ): Promise<AuditLogListResponseDto> {
    return this.auditService.getLogsByTemplate(templateId, page, limit);
  }

  @Get('instances/:instanceId')
  @ApiOperation({ 
    summary: 'Get audit logs for instance',
    description: 'Retrieves all audit logs related to a specific workflow instance, including creation, status changes, step executions, and completions.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 50)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Instance audit logs retrieved successfully',
    type: AuditLogListResponseDto 
  })
  async getInstanceAuditLogs(
    @Param('instanceId') instanceId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ): Promise<AuditLogListResponseDto> {
    return this.auditService.getLogsByInstance(instanceId, page, limit);
  }

  @Get('users/:userId')
  @ApiOperation({ 
    summary: 'Get audit logs for user',
    description: 'Retrieves all audit logs for actions performed by a specific user across all templates and instances.'
  })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 50)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'User audit logs retrieved successfully',
    type: AuditLogListResponseDto 
  })
  async getUserAuditLogs(
    @Param('userId') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ): Promise<AuditLogListResponseDto> {
    return this.auditService.getLogsByUser(userId, page, limit);
  }

  @Get('errors/recent')
  @ApiOperation({ 
    summary: 'Get recent system errors',
    description: 'Retrieves recent system errors and failures for monitoring and troubleshooting purposes.'
  })
  @ApiQuery({ name: 'hours', required: false, description: 'Hours to look back (default: 24)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Recent errors retrieved successfully',
    type: [AuditLogResponseDto] 
  })
  async getRecentErrors(@Query('hours') hours?: number): Promise<AuditLogResponseDto[]> {
    return this.auditService.getSystemErrors(hours || 24);
  }

  @Get('activity/summary')
  @Public()
  @ApiOperation({ 
    summary: 'Get system activity summary',
    description: 'Provides a comprehensive summary of system activity including total actions, unique users, top actions, and daily activity trends.'
  })
  @ApiQuery({ name: 'days', required: false, description: 'Days to include in summary (default: 7)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Activity summary retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalActions: { type: 'number', description: 'Total number of actions' },
        uniqueUsers: { type: 'number', description: 'Number of unique users' },
        topActions: { 
          type: 'array',
          items: {
            type: 'object',
            properties: {
              action: { type: 'string', description: 'Action type' },
              count: { type: 'number', description: 'Number of occurrences' }
            }
          }
        },
        dailyActivity: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              date: { type: 'string', description: 'Date (YYYY-MM-DD)' },
              count: { type: 'number', description: 'Number of actions on that date' }
            }
          }
        }
      }
    }
  })
  async getActivitySummary(@Query('days') days?: number): Promise<{
    totalActions: number;
    uniqueUsers: number;
    topActions: { action: ActionType; count: number }[];
    dailyActivity: { date: string; count: number }[];
  }> {
    return this.auditService.getActivitySummary(days || 7);
  }

  @Get('security/failed-attempts')
  @Public()
  @ApiOperation({ 
    summary: 'Get failed security attempts',
    description: 'Retrieves audit logs for failed login attempts, unauthorized access, and security-related events.'
  })
  @ApiQuery({ name: 'hours', required: false, description: 'Hours to look back (default: 24)' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 50)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Security events retrieved successfully',
    type: AuditLogListResponseDto 
  })
  async getFailedSecurityAttempts(
    @Query('hours') hours?: number,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ): Promise<AuditLogListResponseDto> {
    const fromDate = new Date();
    fromDate.setHours(fromDate.getHours() - (hours || 24));

    const queryDto: AuditLogQueryDto = {
      severity: 'error',
      search: 'unauthorized|failed|security|login',
      fromDate: fromDate.toISOString(),
      page: page || 1,
      limit: limit || 50,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    };

    return this.auditService.getLogs(queryDto);
  }

  @Get('performance/metrics')
  @Public()
  @ApiOperation({ 
    summary: 'Get performance metrics',
    description: 'Retrieves performance-related audit logs including execution times, completion rates, and system performance indicators.'
  })
  @ApiQuery({ name: 'days', required: false, description: 'Days to include in metrics (default: 7)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Performance metrics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalExecutions: { type: 'number' },
        completedExecutions: { type: 'number' },
        failedExecutions: { type: 'number' },
        successRate: { type: 'number' },
        averageExecutionTime: { type: 'number' },
        slowestExecutions: { type: 'array', items: { $ref: '#/components/schemas/AuditLogResponseDto' } },
        dailyPerformance: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              date: { type: 'string' },
              avgTime: { type: 'number' },
              count: { type: 'number' }
            }
          }
        }
      }
    }
  })
  async getPerformanceMetrics(@Query('days') days?: number): Promise<{
    totalExecutions: number;
    completedExecutions: number;
    failedExecutions: number;
    successRate: number;
    averageExecutionTime: number;
    slowestExecutions: AuditLogResponseDto[];
    dailyPerformance: { date: string; avgTime: number; count: number }[];
  }> {
    return this.auditService.getPerformanceMetrics(days || 7);
  }

  @Get('security/events')
  @Public()
  @ApiOperation({ 
    summary: 'Get security events',
    description: 'Retrieves security-related audit logs including failed login attempts, unauthorized access, and security violations.'
  })
  @ApiQuery({ name: 'hours', required: false, description: 'Hours to look back (default: 24)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Security events retrieved successfully',
    type: [AuditLogResponseDto] 
  })
  async getSecurityEvents(@Query('hours') hours?: number): Promise<AuditLogResponseDto[]> {
    return this.auditService.getSecurityEvents(hours || 24);
  }

  @Get('system/health')
  @Public()
  @ApiOperation({ 
    summary: 'Get system health status',
    description: 'Provides a comprehensive system health assessment including error rates, recent issues, and recommendations.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'System health status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalLogs: { type: 'number', description: 'Total logs in last 24 hours' },
        errorRate: { type: 'number', description: 'Error rate percentage' },
        recentErrors: { type: 'number', description: 'Errors in last hour' },
        systemStatus: { 
          type: 'string', 
          enum: ['healthy', 'warning', 'critical'],
          description: 'Overall system status'
        },
        recommendations: { 
          type: 'array', 
          items: { type: 'string' },
          description: 'System recommendations'
        }
      }
    }
  })
  async getSystemHealth(): Promise<{
    totalLogs: number;
    errorRate: number;
    recentErrors: number;
    systemStatus: 'healthy' | 'warning' | 'critical';
    recommendations: string[];
  }> {
    return this.auditService.getSystemHealth();
  }

  @Get('export')
  @Public()
  @ApiOperation({ 
    summary: 'Export audit logs',
    description: 'Exports audit logs in various formats for compliance reporting and analysis.'
  })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'csv', 'xml'], description: 'Export format (default: json)' })
  @ApiQuery({ name: 'fromDate', required: false, description: 'Start date for export' })
  @ApiQuery({ name: 'toDate', required: false, description: 'End date for export' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Audit logs exported successfully',
    schema: {
      type: 'object',
      properties: {
        format: { type: 'string' },
        totalRecords: { type: 'number' },
        data: { type: 'string', description: 'Base64 encoded export data' },
        filename: { type: 'string' },
        exportedAt: { type: 'string' }
      }
    }
  })
  async exportLogs(
    @Query('format') format: 'json' | 'csv' | 'xml' = 'json',
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string
  ): Promise<{
    format: string;
    totalRecords: number;
    data: string;
    filename: string;
    exportedAt: string;
  }> {
    const queryDto: AuditLogQueryDto = {
      fromDate,
      toDate,
      page: 1,
      limit: 10000 // Large limit for export
    };

    const result = await this.auditService.getLogs(queryDto);
    
    let data: string;
    let filename: string;

    switch (format) {
      case 'csv':
        data = this.convertToCSV(result.logs);
        filename = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
        break;
      case 'xml':
        data = this.convertToXML(result.logs);
        filename = `audit_logs_${new Date().toISOString().split('T')[0]}.xml`;
        break;
      default:
        data = Buffer.from(JSON.stringify(result.logs, null, 2)).toString('base64');
        filename = `audit_logs_${new Date().toISOString().split('T')[0]}.json`;
    }

    return {
      format,
      totalRecords: result.total,
      data,
      filename,
      exportedAt: new Date().toISOString()
    };
  }

  @Get('test-public')
  @Public()
  @ApiOperation({ 
    summary: 'Test public endpoint',
    description: 'Simple test endpoint to verify @Public() decorator is working.'
  })
  async testPublic(): Promise<{ message: string; timestamp: string }> {
    return {
      message: 'Public endpoint is working!',
      timestamp: new Date().toISOString()
    };
  }

  private convertToCSV(logs: AuditLogResponseDto[]): string {
    const headers = ['ID', 'Action', 'Description', 'User', 'Severity', 'Created At'];
    const rows = logs.map(log => [
      log.id,
      log.action,
      log.description,
      log.userName,
      log.severity,
      log.createdAt.toISOString()
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    return Buffer.from(csvContent).toString('base64');
  }

  private convertToXML(logs: AuditLogResponseDto[]): string {
    const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<auditLogs>
  ${logs.map(log => `
  <log>
    <id>${log.id}</id>
    <action>${log.action}</action>
    <description>${log.description}</description>
    <user>${log.userName}</user>
    <severity>${log.severity}</severity>
    <createdAt>${log.createdAt.toISOString()}</createdAt>
  </log>`).join('')}
</auditLogs>`;

    return Buffer.from(xmlContent).toString('base64');
  }
} 