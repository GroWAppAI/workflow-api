import { Controller, Get, Param, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { MonitoringService, DashboardMetrics, ProjectMetrics, Alert } from '../services/monitoring.service';
import { PermissionsService } from '../../auth/permissions.service';
import { PermissionGuard, RequireMonitoringRead, RequireMonitoringManage } from '../../auth/permission.guard';
import { User, AuthUser } from '../../auth/user.decorator';
import { DashboardMetricsDto, ProjectMetricsDto, AlertDto } from '../dto/responses.dto';
import { Public } from '../../auth/public.decorator';

export interface AcknowledgeAlertDto {
  acknowledgedBy: string;
  comment?: string;
}

@Controller('monitoring')
@ApiTags('Monitoring & Dashboard')
export class MonitoringController {
  constructor(
    private readonly monitoringService: MonitoringService,
  ) {}

  @Get('dashboard')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get real-time dashboard metrics',
    description: 'Retrieves comprehensive dashboard metrics including system health, performance, and recent activity'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Dashboard metrics retrieved successfully',
    type: DashboardMetricsDto
  })
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    return this.monitoringService.getDashboardMetrics();
  }

  @Get('test')
  @Public()
  @ApiOperation({ summary: 'Test monitoring endpoint' })
  async test() {
    return { message: 'Monitoring controller is working!' };
  }

  @Get('health')
  @Public()
  @ApiOperation({ 
    summary: 'Get system health status',
    description: 'Retrieves current system health including uptime, memory usage, CPU usage, and database connections'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'System health status retrieved successfully'
  })
  async getSystemHealth() {
    return this.monitoringService.getSystemHealth();
  }

  @Get('performance')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get performance metrics',
    description: 'Retrieves performance metrics including execution times, success rates, throughput, and response times'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Performance metrics retrieved successfully'
  })
  async getPerformanceMetrics() {
    return this.monitoringService.getPerformanceMetrics();
  }

  @Get('activity')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get recent activity',
    description: 'Retrieves recent system activity including workflow events, user actions, and system alerts'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Recent activity retrieved successfully'
  })
  async getRecentActivity() {
    return this.monitoringService.getRecentActivity();
  }

  @Get('alerts')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get active alerts',
    description: 'Retrieves all active system alerts that require attention'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Active alerts retrieved successfully'
  })
  async getAlerts() {
    return this.monitoringService.getAlerts();
  }

  @Post('alerts/:alertId/acknowledge')
  @RequireMonitoringManage()
  @ApiOperation({ 
    summary: 'Acknowledge an alert',
    description: 'Marks an alert as acknowledged by the specified user'
  })
  @ApiParam({ name: 'alertId', description: 'ID of the alert to acknowledge' })
  @ApiResponse({ 
    status: 200, 
    description: 'Alert acknowledged successfully'
  })
  async acknowledgeAlert(
    @Param('alertId') alertId: string,
    @Body() acknowledgeDto: AcknowledgeAlertDto,
    @User() user: AuthUser
  ) {
    const success = this.monitoringService.acknowledgeAlert(alertId, acknowledgeDto.acknowledgedBy);
    
    if (!success) {
      throw new Error('Alert not found or already acknowledged');
    }

    return {
      message: 'Alert acknowledged successfully',
      alertId,
      acknowledgedBy: acknowledgeDto.acknowledgedBy,
      acknowledgedAt: new Date()
    };
  }

  @Get('projects/:projectId/metrics')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get project-specific metrics',
    description: 'Retrieves detailed metrics for a specific project including workflow statistics and team performance'
  })
  @ApiParam({ name: 'projectId', description: 'ID of the project' })
  @ApiResponse({ 
    status: 200, 
    description: 'Project metrics retrieved successfully',
    type: ProjectMetricsDto
  })
  async getProjectMetrics(@Param('projectId') projectId: string): Promise<ProjectMetrics> {
    return this.monitoringService.getProjectMetrics(projectId);
  }

  @Get('projects/:projectId/health')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get project health status',
    description: 'Retrieves health status for a specific project including workflow success rates and error counts'
  })
  @ApiParam({ name: 'projectId', description: 'ID of the project' })
  @ApiResponse({ 
    status: 200, 
    description: 'Project health status retrieved successfully'
  })
  async getProjectHealth(@Param('projectId') projectId: string) {
    const metrics = await this.monitoringService.getProjectMetrics(projectId);
    
    // Calculate health status based on metrics
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';
    const issues: string[] = [];

    if (metrics.successRate < 80) {
      status = 'critical';
      issues.push(`Low success rate: ${metrics.successRate.toFixed(1)}%`);
    } else if (metrics.successRate < 95) {
      status = 'warning';
      issues.push(`Below target success rate: ${metrics.successRate.toFixed(1)}%`);
    }

    if (metrics.failedWorkflows > 5) {
      if (status === 'healthy') status = 'warning';
      issues.push(`${metrics.failedWorkflows} failed workflows`);
    }

    if (metrics.averageExecutionTime > 300) { // 5 minutes
      if (status === 'healthy') status = 'warning';
      issues.push(`High average execution time: ${metrics.averageExecutionTime.toFixed(1)}s`);
    }

    return {
      projectId,
      projectName: metrics.projectName,
      status,
      metrics,
      issues,
      lastUpdated: new Date()
    };
  }

  @Get('projects/:projectId/activity')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get project activity',
    description: 'Retrieves recent activity for a specific project'
  })
  @ApiParam({ name: 'projectId', description: 'ID of the project' })
  @ApiResponse({ 
    status: 200, 
    description: 'Project activity retrieved successfully'
  })
  async getProjectActivity(@Param('projectId') projectId: string) {
    // This would typically filter activity by project
    const activity = await this.monitoringService.getRecentActivity();
    return activity.filter(item => 
      item.metadata?.projectId === projectId || 
      item.description?.includes(projectId)
    );
  }

  @Get('performance/trends')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get performance trends',
    description: 'Retrieves performance trends over time including execution times and success rates'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Performance trends retrieved successfully'
  })
  async getPerformanceTrends() {
    // This would typically aggregate performance data over time
    const metrics = await this.monitoringService.getPerformanceMetrics();
    
    return {
      trends: {
        executionTime: {
          current: metrics.averageExecutionTime,
          previous: metrics.averageExecutionTime * 0.95, // Simulated previous period
          change: 5.0 // 5% increase
        },
        successRate: {
          current: metrics.successRate,
          previous: metrics.successRate * 1.02, // Simulated previous period
          change: -2.0 // 2% decrease
        },
        throughput: {
          current: metrics.throughput,
          previous: metrics.throughput * 0.98, // Simulated previous period
          change: 2.0 // 2% increase
        }
      },
      period: 'last-24-hours',
      lastUpdated: new Date()
    };
  }

  @Get('system/status')
  @RequireMonitoringRead()
  @ApiOperation({ 
    summary: 'Get comprehensive system status',
    description: 'Retrieves comprehensive system status including all health indicators and performance metrics'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'System status retrieved successfully'
  })
  async getSystemStatus() {
    const [dashboardMetrics, systemHealth, performanceMetrics] = await Promise.all([
      this.monitoringService.getDashboardMetrics(),
      this.monitoringService.getSystemHealth(),
      this.monitoringService.getPerformanceMetrics()
    ]);

    return {
      timestamp: new Date(),
      overallStatus: systemHealth.status,
      metrics: {
        instances: {
          total: dashboardMetrics.totalInstances,
          active: dashboardMetrics.activeInstances,
          completed: dashboardMetrics.completedInstances,
          failed: dashboardMetrics.failedInstances
        },
        templates: {
          total: dashboardMetrics.totalTemplates,
          active: dashboardMetrics.activeTemplates
        },
        projects: {
          total: dashboardMetrics.totalProjects,
          active: dashboardMetrics.activeProjects
        }
      },
      health: systemHealth,
      performance: performanceMetrics,
      alerts: dashboardMetrics.alerts.length,
      recentActivity: dashboardMetrics.recentActivity.length
    };
  }

  @Post('alerts/test')
  @RequireMonitoringManage()
  @ApiOperation({ 
    summary: 'Create test alert',
    description: 'Creates a test alert for monitoring system verification'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Test alert created successfully'
  })
  async createTestAlert(@User() user: AuthUser) {
    this.monitoringService.addAlert({
      severity: 'info',
      title: 'Test Alert',
      message: 'This is a test alert created for system verification',
      metadata: {
        createdBy: user.sub,
        test: true
      }
    });

    return {
      message: 'Test alert created successfully',
      timestamp: new Date()
    };
  }
} 