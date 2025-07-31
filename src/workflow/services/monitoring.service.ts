import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowInstance } from '../entities/workflow-instance.entity';
import { InstanceStep } from '../entities/instance-step.entity';
import { AuditLog } from '../entities/audit-log.entity';
import { PolicyTemplate } from '../entities/policy-template.entity';
import { ProjectPolicy } from '../entities/project-policy.entity';

export interface DashboardMetrics {
  totalInstances: number;
  activeInstances: number;
  completedInstances: number;
  failedInstances: number;
  totalTemplates: number;
  activeTemplates: number;
  totalProjects: number;
  activeProjects: number;
  systemHealth: SystemHealth;
  performanceMetrics: PerformanceMetrics;
  recentActivity: ActivityItem[];
  alerts: Alert[];
}

export interface SystemHealth {
  status: 'healthy' | 'warning' | 'critical';
  uptime: number;
  memoryUsage: number;
  cpuUsage: number;
  databaseConnections: number;
  activeConnections: number;
  lastHealthCheck: Date;
  issues: HealthIssue[];
}

export interface PerformanceMetrics {
  averageExecutionTime: number;
  successRate: number;
  errorRate: number;
  throughput: number;
  responseTime: number;
  queueSize: number;
  activeWorkers: number;
}

export interface ActivityItem {
  id: string;
  type: 'workflow_started' | 'workflow_completed' | 'workflow_failed' | 'template_created' | 'user_login' | 'system_alert';
  title: string;
  description: string;
  timestamp: Date;
  userId?: string;
  userName?: string;
  metadata?: Record<string, any>;
}

export interface Alert {
  id: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  title: string;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  metadata?: Record<string, any>;
}

export interface HealthIssue {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  timestamp: Date;
  resolved: boolean;
  resolvedAt?: Date;
  metadata?: Record<string, any>;
}

export interface ProjectMetrics {
  projectId: string;
  projectName: string;
  totalWorkflows: number;
  activeWorkflows: number;
  completedWorkflows: number;
  failedWorkflows: number;
  averageExecutionTime: number;
  successRate: number;
  lastActivity: Date;
  teamSize: number;
  templates: number;
}

@Injectable()
export class MonitoringService {
  private readonly logger = new Logger(MonitoringService.name);
  private readonly alerts: Alert[] = [];
  private readonly healthIssues: HealthIssue[] = [];

  constructor(
    @InjectRepository(WorkflowInstance)
    private readonly instanceRepository: Repository<WorkflowInstance>,
    @InjectRepository(InstanceStep)
    private readonly stepRepository: Repository<InstanceStep>,
    @InjectRepository(AuditLog)
    private readonly auditRepository: Repository<AuditLog>,
    @InjectRepository(PolicyTemplate)
    private readonly templateRepository: Repository<PolicyTemplate>,
    @InjectRepository(ProjectPolicy)
    private readonly projectPolicyRepository: Repository<ProjectPolicy>,
  ) {}

  /**
   * Get comprehensive dashboard metrics
   */
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    try {
      const [
        totalInstances,
        activeInstances,
        completedInstances,
        failedInstances,
        totalTemplates,
        activeTemplates,
        totalProjects,
        activeProjects,
        systemHealth,
        performanceMetrics,
        recentActivity,
        alerts
      ] = await Promise.all([
        this.getInstanceCount(),
        this.getActiveInstanceCount(),
        this.getCompletedInstanceCount(),
        this.getFailedInstanceCount(),
        this.getTemplateCount(),
        this.getActiveTemplateCount(),
        this.getProjectCount(),
        this.getActiveProjectCount(),
        this.getSystemHealth(),
        this.getPerformanceMetrics(),
        this.getRecentActivity(),
        this.getAlerts()
      ]);

      return {
        totalInstances,
        activeInstances,
        completedInstances,
        failedInstances,
        totalTemplates,
        activeTemplates,
        totalProjects,
        activeProjects,
        systemHealth,
        performanceMetrics,
        recentActivity,
        alerts
      };
    } catch (error) {
      this.logger.error('Failed to get dashboard metrics:', error);
      // Return safe defaults
      return {
        totalInstances: 0,
        activeInstances: 0,
        completedInstances: 0,
        failedInstances: 0,
        totalTemplates: 0,
        activeTemplates: 0,
        totalProjects: 0,
        activeProjects: 0,
        systemHealth: await this.getSystemHealth(),
        performanceMetrics: await this.getPerformanceMetrics(),
        recentActivity: [],
        alerts: []
      };
    }
  }

  /**
   * Get real-time system health
   */
  async getSystemHealth(): Promise<SystemHealth> {
    const uptime = process.uptime();
    const memoryUsage = process.memoryUsage();
    const cpuUsage = await this.getCPUUsage();
    const databaseConnections = await this.getDatabaseConnectionCount();
    const activeConnections = await this.getActiveConnectionCount();

    // Determine overall health status
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';
    const issues: HealthIssue[] = [];

    // Check memory usage
    if (memoryUsage.heapUsed / memoryUsage.heapTotal > 0.9) {
      status = 'critical';
      issues.push({
        id: 'memory-high',
        severity: 'critical',
        title: 'High Memory Usage',
        description: `Memory usage is at ${Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100)}%`,
        timestamp: new Date(),
        resolved: false
      });
    } else if (memoryUsage.heapUsed / memoryUsage.heapTotal > 0.7) {
      if (status === 'healthy') status = 'warning';
      issues.push({
        id: 'memory-warning',
        severity: 'medium',
        title: 'Elevated Memory Usage',
        description: `Memory usage is at ${Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100)}%`,
        timestamp: new Date(),
        resolved: false
      });
    }

    // Check database connections
    if (databaseConnections > 100) {
      status = 'critical';
      issues.push({
        id: 'db-connections-high',
        severity: 'critical',
        title: 'High Database Connections',
        description: `${databaseConnections} active database connections`,
        timestamp: new Date(),
        resolved: false
      });
    }

    // Check for failed instances
    const failedInstances = await this.getFailedInstanceCount();
    if (failedInstances > 10) {
      if (status === 'healthy') status = 'warning';
      issues.push({
        id: 'failed-instances',
        severity: 'high',
        title: 'Multiple Failed Workflows',
        description: `${failedInstances} workflows have failed recently`,
        timestamp: new Date(),
        resolved: false
      });
    }

    return {
      status,
      uptime,
      memoryUsage: memoryUsage.heapUsed / memoryUsage.heapTotal,
      cpuUsage,
      databaseConnections,
      activeConnections,
      lastHealthCheck: new Date(),
      issues
    };
  }

  /**
   * Get performance metrics
   */
  async getPerformanceMetrics(): Promise<PerformanceMetrics> {
    try {
      const [averageExecutionTime, successRate, errorRate, throughput, responseTime, queueSize, activeWorkers] = await Promise.all([
        this.getAverageExecutionTime(),
        this.getSuccessRate(),
        this.getErrorRate(),
        this.getThroughput(),
        this.getAverageResponseTime(),
        this.getQueueSize(),
        this.getActiveWorkers()
      ]);

      return {
        averageExecutionTime,
        successRate,
        errorRate,
        throughput,
        responseTime,
        queueSize,
        activeWorkers
      };
    } catch (error) {
      this.logger.error('Failed to get performance metrics:', error);
      // Return safe defaults
      return {
        averageExecutionTime: 0,
        successRate: 100,
        errorRate: 0,
        throughput: 0,
        responseTime: 0,
        queueSize: 0,
        activeWorkers: 0
      };
    }
  }

  /**
   * Get recent activity
   */
  async getRecentActivity(): Promise<ActivityItem[]> {
    try {
      const recentLogs = await this.auditRepository.find({
        where: {},
        order: { createdAt: 'DESC' },
        take: 20
      });

      return recentLogs.map(log => ({
        id: log.id,
        type: this.mapAuditActionToActivityType(log.action),
        title: this.getActivityTitle(log.action),
        description: log.description,
        timestamp: log.createdAt,
        userId: log.userId,
        userName: log.userName,
        metadata: log.context
      }));
    } catch (error) {
      this.logger.error('Failed to get recent activity:', error);
      return [];
    }
  }

  /**
   * Get alerts
   */
  async getAlerts(): Promise<Alert[]> {
    return this.alerts.filter(alert => !alert.acknowledged);
  }

  /**
   * Get project-specific metrics
   */
  async getProjectMetrics(projectId: string): Promise<ProjectMetrics> {
    try {
      const [totalWorkflows, activeWorkflows, completedWorkflows, failedWorkflows, averageExecutionTime, successRate, lastActivity, teamSize, templates] = await Promise.all([
        this.getProjectWorkflowCount(projectId),
        this.getProjectActiveWorkflowCount(projectId),
        this.getProjectCompletedWorkflowCount(projectId),
        this.getProjectFailedWorkflowCount(projectId),
        this.getProjectAverageExecutionTime(projectId),
        this.getProjectSuccessRate(projectId),
        this.getProjectLastActivity(projectId),
        this.getProjectTeamSize(projectId),
        this.getProjectTemplateCount(projectId)
      ]);

      return {
        projectId,
        projectName: projectId, // Could be enhanced to get actual project name
        totalWorkflows,
        activeWorkflows,
        completedWorkflows,
        failedWorkflows,
        averageExecutionTime,
        successRate,
        lastActivity,
        teamSize,
        templates
      };
    } catch (error) {
      this.logger.error(`Failed to get project metrics for ${projectId}:`, error);
      // Return safe defaults
      return {
        projectId,
        projectName: projectId,
        totalWorkflows: 0,
        activeWorkflows: 0,
        completedWorkflows: 0,
        failedWorkflows: 0,
        averageExecutionTime: 0,
        successRate: 100,
        lastActivity: new Date(),
        teamSize: 0,
        templates: 0
      };
    }
  }

  /**
   * Add an alert
   */
  addAlert(alert: Omit<Alert, 'id' | 'timestamp' | 'acknowledged'>): void {
    const newAlert: Alert = {
      ...alert,
      id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      acknowledged: false
    };
    this.alerts.push(newAlert);
    this.logger.warn(`Alert added: ${alert.title} - ${alert.message}`);
  }

  /**
   * Acknowledge an alert
   */
  acknowledgeAlert(alertId: string, acknowledgedBy: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;
      alert.acknowledgedBy = acknowledgedBy;
      alert.acknowledgedAt = new Date();
      return true;
    }
    return false;
  }

  /**
   * Get CPU usage (simplified implementation)
   */
  private async getCPUUsage(): Promise<number> {
    // Simplified CPU usage calculation
    // In a real implementation, you'd use a library like 'os-utils'
    return Math.random() * 0.3 + 0.1; // Simulate 10-40% CPU usage
  }

  /**
   * Get database connection count
   */
  private async getDatabaseConnectionCount(): Promise<number> {
    try {
      const result = await this.instanceRepository.query('SELECT count(*) as count FROM pg_stat_activity');
      return parseInt(result[0]?.count || '0');
    } catch (error) {
      this.logger.error('Failed to get database connection count:', error);
      return 0;
    }
  }

  /**
   * Get active connection count
   */
  private async getActiveConnectionCount(): Promise<number> {
    try {
      const result = await this.instanceRepository.query(
        "SELECT count(*) as count FROM pg_stat_activity WHERE state = 'active'"
      );
      return parseInt(result[0]?.count || '0');
    } catch (error) {
      this.logger.error('Failed to get active connection count:', error);
      return 0;
    }
  }

  /**
   * Get instance counts
   */
  private async getInstanceCount(): Promise<number> {
    try {
      return await this.instanceRepository.count();
    } catch (error) {
      this.logger.error('Failed to get instance count:', error);
      return 0;
    }
  }

  private async getActiveInstanceCount(): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { status: 'running' } });
    } catch (error) {
      this.logger.error('Failed to get active instance count:', error);
      return 0;
    }
  }

  private async getCompletedInstanceCount(): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { status: 'completed' } });
    } catch (error) {
      this.logger.error('Failed to get completed instance count:', error);
      return 0;
    }
  }

  private async getFailedInstanceCount(): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { status: 'failed' } });
    } catch (error) {
      this.logger.error('Failed to get failed instance count:', error);
      return 0;
    }
  }

  /**
   * Get template counts
   */
  private async getTemplateCount(): Promise<number> {
    try {
      return await this.templateRepository.count();
    } catch (error) {
      this.logger.error('Failed to get template count:', error);
      return 0;
    }
  }

  private async getActiveTemplateCount(): Promise<number> {
    try {
      return await this.templateRepository.count({ where: { isActive: true } });
    } catch (error) {
      this.logger.error('Failed to get active template count:', error);
      return 0;
    }
  }

  /**
   * Get project counts
   */
  private async getProjectCount(): Promise<number> {
    try {
      return await this.projectPolicyRepository.count();
    } catch (error) {
      this.logger.error('Failed to get project count:', error);
      return 0;
    }
  }

  private async getActiveProjectCount(): Promise<number> {
    try {
      return await this.projectPolicyRepository.count({ where: { active: true } });
    } catch (error) {
      this.logger.error('Failed to get active project count:', error);
      return 0;
    }
  }

  /**
   * Get performance metrics
   */
  private async getAverageExecutionTime(): Promise<number> {
    try {
      const result = await this.instanceRepository
        .createQueryBuilder('instance')
        .select('AVG(EXTRACT(EPOCH FROM (instance.completedAt - instance.startedAt)))', 'avgTime')
        .where('instance.completedAt IS NOT NULL')
        .getRawOne();
      
      return parseFloat(result?.avgTime || '0');
    } catch (error) {
      this.logger.error('Failed to get average execution time:', error);
      return 0;
    }
  }

  private async getSuccessRate(): Promise<number> {
    try {
      const [completed, failed] = await Promise.all([
        this.instanceRepository.count({ where: { status: 'completed' } }),
        this.instanceRepository.count({ where: { status: 'failed' } })
      ]);
      
      const total = completed + failed;
      return total > 0 ? (completed / total) * 100 : 100;
    } catch (error) {
      this.logger.error('Failed to get success rate:', error);
      return 100; // Safe default
    }
  }

  private async getErrorRate(): Promise<number> {
    try {
      const [completed, failed] = await Promise.all([
        this.instanceRepository.count({ where: { status: 'completed' } }),
        this.instanceRepository.count({ where: { status: 'failed' } })
      ]);
      
      const total = completed + failed;
      return total > 0 ? (failed / total) * 100 : 0;
    } catch (error) {
      this.logger.error('Failed to get error rate:', error);
      return 0; // Safe default
    }
  }

  private async getThroughput(): Promise<number> {
    try {
      const lastHour = new Date(Date.now() - 60 * 60 * 1000);
      const count = await this.instanceRepository.count({
        where: {
          createdAt: lastHour
        }
      });
      return count; // Instances per hour
    } catch (error) {
      this.logger.error('Failed to get throughput:', error);
      return 0;
    }
  }

  private async getAverageResponseTime(): Promise<number> {
    // Simplified response time calculation
    return 150; // ms
  }

  private async getQueueSize(): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { status: 'pending' } });
    } catch (error) {
      this.logger.error('Failed to get queue size:', error);
      return 0;
    }
  }

  private async getActiveWorkers(): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { status: 'running' } });
    } catch (error) {
      this.logger.error('Failed to get active workers:', error);
      return 0;
    }
  }

  /**
   * Get project-specific metrics
   */
  private async getProjectWorkflowCount(projectId: string): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { context: { projectId } } });
    } catch (error) {
      this.logger.error(`Failed to get project workflow count for ${projectId}:`, error);
      return 0;
    }
  }

  private async getProjectActiveWorkflowCount(projectId: string): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { context: { projectId }, status: 'running' } });
    } catch (error) {
      this.logger.error(`Failed to get project active workflow count for ${projectId}:`, error);
      return 0;
    }
  }

  private async getProjectCompletedWorkflowCount(projectId: string): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { context: { projectId }, status: 'completed' } });
    } catch (error) {
      this.logger.error(`Failed to get project completed workflow count for ${projectId}:`, error);
      return 0;
    }
  }

  private async getProjectFailedWorkflowCount(projectId: string): Promise<number> {
    try {
      return await this.instanceRepository.count({ where: { context: { projectId }, status: 'failed' } });
    } catch (error) {
      this.logger.error(`Failed to get project failed workflow count for ${projectId}:`, error);
      return 0;
    }
  }

  private async getProjectAverageExecutionTime(projectId: string): Promise<number> {
    try {
      const result = await this.instanceRepository
        .createQueryBuilder('instance')
        .select('AVG(EXTRACT(EPOCH FROM (instance.completedAt - instance.startedAt)))', 'avgTime')
        .where('instance.projectId = :projectId', { projectId })
        .andWhere('instance.completedAt IS NOT NULL')
        .getRawOne();
      
      return parseFloat(result?.avgTime || '0');
    } catch (error) {
      this.logger.error(`Failed to get project average execution time for ${projectId}:`, error);
      return 0;
    }
  }

  private async getProjectSuccessRate(projectId: string): Promise<number> {
    try {
      const [completed, failed] = await Promise.all([
        this.instanceRepository.count({ where: { context: { projectId }, status: 'completed' } }),
        this.instanceRepository.count({ where: { context: { projectId }, status: 'failed' } })
      ]);
      
      const total = completed + failed;
      return total > 0 ? (completed / total) * 100 : 100;
    } catch (error) {
      this.logger.error(`Failed to get project success rate for ${projectId}:`, error);
      return 100; // Safe default
    }
  }

  private async getProjectLastActivity(projectId: string): Promise<Date> {
    try {
      const result = await this.instanceRepository
        .createQueryBuilder('instance')
        .select('MAX(instance.updatedAt)', 'lastActivity')
        .where('instance.projectId = :projectId', { projectId })
        .getRawOne();
      
      return result?.lastActivity ? new Date(result.lastActivity) : new Date();
    } catch (error) {
      this.logger.error(`Failed to get project last activity for ${projectId}:`, error);
      return new Date();
    }
  }

  private async getProjectTeamSize(projectId: string): Promise<number> {
    // Simplified team size calculation
    return 5; // Could be enhanced to count actual team members
  }

  private async getProjectTemplateCount(projectId: string): Promise<number> {
    // PolicyTemplate doesn't have projectId field, return 0 for now
    // This should be implemented based on the actual relationship between templates and projects
    return 0;
  }

  /**
   * Map audit action to activity type
   */
  private mapAuditActionToActivityType(action: string): ActivityItem['type'] {
    const mapping: Record<string, ActivityItem['type']> = {
      'workflow_started': 'workflow_started',
      'workflow_completed': 'workflow_completed',
      'workflow_failed': 'workflow_failed',
      'template_created': 'template_created',
      'user_login': 'user_login',
      'system_alert': 'system_alert'
    };
    
    return mapping[action] || 'user_login';
  }

  /**
   * Get activity title
   */
  private getActivityTitle(action: string): string {
    const titles: Record<string, string> = {
      'workflow_started': 'Workflow Started',
      'workflow_completed': 'Workflow Completed',
      'workflow_failed': 'Workflow Failed',
      'template_created': 'Template Created',
      'user_login': 'User Login',
      'system_alert': 'System Alert'
    };
    
    return titles[action] || 'Activity';
  }
} 