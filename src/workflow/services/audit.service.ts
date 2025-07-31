import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like, ILike } from 'typeorm';
import { AuditLog, ActionType, LogContext } from '../entities/audit-log.entity';
import { AuditLogQueryDto, AuditLogListResponseDto, AuditLogResponseDto } from '../dto/audit.dto';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async getLogs(queryDto: AuditLogQueryDto): Promise<AuditLogListResponseDto> {
    const {
      action,
      userId,
      templateId,
      instanceId,
      projectId,
      severity,
      fromDate,
      toDate,
      search,
      page = 1,
      limit = 50,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = queryDto;

    const offset = (page - 1) * limit;

    const queryBuilder = this.auditLogRepository.createQueryBuilder('log');

    // Apply filters
    if (action) {
      queryBuilder.andWhere('log.action = :action', { action });
    }

    if (userId) {
      queryBuilder.andWhere('log.userId = :userId', { userId });
    }

    if (templateId) {
      queryBuilder.andWhere("log.context->>'templateId' = :templateId", { templateId });
    }

    if (instanceId) {
      queryBuilder.andWhere("log.context->>'instanceId' = :instanceId", { instanceId });
    }

    if (projectId) {
      queryBuilder.andWhere("log.context->>'projectId' = :projectId", { projectId });
    }

    if (severity) {
      queryBuilder.andWhere('log.severity = :severity', { severity });
    }

    if (fromDate && toDate) {
      // Validate dates before using them
      const fromDateObj = new Date(fromDate);
      const toDateObj = new Date(toDate);
      
      if (!isNaN(fromDateObj.getTime()) && !isNaN(toDateObj.getTime())) {
        queryBuilder.andWhere('log.createdAt BETWEEN :fromDate AND :toDate', {
          fromDate: fromDateObj,
          toDate: toDateObj
        });
      }
    } else if (fromDate) {
      const fromDateObj = new Date(fromDate);
      if (!isNaN(fromDateObj.getTime())) {
        queryBuilder.andWhere('log.createdAt >= :fromDate', {
          fromDate: fromDateObj
        });
      }
    } else if (toDate) {
      const toDateObj = new Date(toDate);
      if (!isNaN(toDateObj.getTime())) {
        queryBuilder.andWhere('log.createdAt <= :toDate', {
          toDate: toDateObj
        });
      }
    }

    if (search) {
      queryBuilder.andWhere(
        '(log.description ILIKE :search OR log.userName ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    // Apply sorting
    const validSortFields = ['createdAt', 'action', 'userId', 'userName', 'severity'];
    const actualSortBy = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    queryBuilder.orderBy(`log.${actualSortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Get total count for pagination
    const totalQuery = queryBuilder.clone();
    const total = await totalQuery.getCount();

    // Apply pagination
    const logs = await queryBuilder
      .skip(offset)
      .take(limit)
      .getMany();

    // Calculate filter summary
    const filterSummary = await this.calculateFilterSummary(queryDto);

    return {
      logs: logs.map(log => this.mapToResponseDto(log)),
      total,
      page,
      limit,
      filterSummary
    };
  }

  async getLogsByTemplate(templateId: string, page: number = 1, limit: number = 50): Promise<AuditLogListResponseDto> {
    return this.getLogs({
      templateId,
      page,
      limit,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    });
  }

  async getLogsByInstance(instanceId: string, page: number = 1, limit: number = 50): Promise<AuditLogListResponseDto> {
    return this.getLogs({
      instanceId,
      page,
      limit,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    });
  }

  async getLogsByUser(userId: string, page: number = 1, limit: number = 50): Promise<AuditLogListResponseDto> {
    return this.getLogs({
      userId,
      page,
      limit,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    });
  }

  async getSystemErrors(hours: number = 24): Promise<AuditLogResponseDto[]> {
    const toDate = new Date();
    const fromDate = new Date(toDate.getTime() - (hours * 60 * 60 * 1000));

    // Validate dates
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      console.warn('Invalid date calculation in getSystemErrors');
      return [];
    }

    const errorLogs = await this.auditLogRepository.find({
      where: {
        severity: 'error',
        createdAt: Between(fromDate, toDate)
      },
      order: { createdAt: 'DESC' },
      take: 100
    });

    return errorLogs.map(log => this.mapToResponseDto(log));
  }

  async getActivitySummary(days: number = 7): Promise<{
    totalActions: number;
    uniqueUsers: number;
    topActions: { action: ActionType; count: number }[];
    dailyActivity: { date: string; count: number }[];
  }> {
    try {
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - days);
      const toDate = new Date();

      // Validate dates
      if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
        console.warn('Invalid date calculation in getActivitySummary');
        return {
          totalActions: 0,
          uniqueUsers: 0,
          topActions: [],
          dailyActivity: []
        };
      }

      // Get total actions count
      const totalActions = await this.auditLogRepository.count({
        where: {
          createdAt: Between(fromDate, toDate)
        }
      });

      // Get unique users count
      const uniqueUsersResult = await this.auditLogRepository
        .createQueryBuilder('log')
        .select('COUNT(DISTINCT log.userId)', 'count')
        .where('log.createdAt >= :fromDate', { fromDate })
        .getRawOne();
      const uniqueUsers = parseInt(uniqueUsersResult?.count || '0') || 0;

      // Get top actions
      const topActionsResult = await this.auditLogRepository
        .createQueryBuilder('log')
        .select('log.action', 'action')
        .addSelect('COUNT(*)', 'count')
        .where('log.createdAt >= :fromDate', { fromDate })
        .groupBy('log.action')
        .orderBy('COUNT(*)', 'DESC')
        .limit(10)
        .getRawMany();

      const topActions = topActionsResult.map(row => ({
        action: row.action,
        count: parseInt(row.count || '0')
      }));

      // Get daily activity
      const dailyActivityResult = await this.auditLogRepository
        .createQueryBuilder('log')
        .select('DATE(log.createdAt)', 'date')
        .addSelect('COUNT(*)', 'count')
        .where('log.createdAt >= :fromDate', { fromDate })
        .groupBy('DATE(log.createdAt)')
        .orderBy('DATE(log.createdAt)', 'ASC')
        .getRawMany();

      const dailyActivity = dailyActivityResult.map(row => ({
        date: row.date,
        count: parseInt(row.count || '0')
      }));

      return {
        totalActions,
        uniqueUsers,
        topActions,
        dailyActivity
      };
    } catch (error) {
      console.warn('Error in getActivitySummary:', error);
      return {
        totalActions: 0,
        uniqueUsers: 0,
        topActions: [],
        dailyActivity: []
      };
    }
  }

  async getSecurityEvents(hours: number = 24): Promise<AuditLogResponseDto[]> {
    const toDate = new Date();
    const fromDate = new Date(toDate.getTime() - (hours * 60 * 60 * 1000));

    // Validate dates
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      console.warn('Invalid date calculation in getSecurityEvents');
      return [];
    }

    const securityLogs = await this.auditLogRepository.find({
      where: {
        severity: 'error',
        createdAt: Between(fromDate, toDate)
      },
      order: { createdAt: 'DESC' },
      take: 100
    });

    // Filter for security-related events
    const securityEvents = securityLogs.filter(log => 
      log.description.toLowerCase().includes('unauthorized') ||
      log.description.toLowerCase().includes('failed login') ||
      log.description.toLowerCase().includes('security') ||
      log.description.toLowerCase().includes('access denied')
    );

    return securityEvents.map(log => this.mapToResponseDto(log));
  }

  async getPerformanceMetrics(days: number = 7): Promise<{
    totalExecutions: number;
    completedExecutions: number;
    failedExecutions: number;
    successRate: number;
    averageExecutionTime: number;
    slowestExecutions: AuditLogResponseDto[];
    dailyPerformance: { date: string; avgTime: number; count: number }[];
  }> {
    try {
      const fromDate = new Date();
      fromDate.setDate(fromDate.getDate() - days);
      const toDate = new Date();

      // Validate dates
      if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
        console.warn('Invalid date calculation in getPerformanceMetrics');
        return {
          totalExecutions: 0,
          completedExecutions: 0,
          failedExecutions: 0,
          successRate: 0,
          averageExecutionTime: 0,
          slowestExecutions: [],
          dailyPerformance: []
        };
      }

      // Get execution logs
      const executionLogs = await this.auditLogRepository.find({
        where: {
          action: 'instance_completed',
          createdAt: Between(fromDate, toDate)
        },
        order: { createdAt: 'DESC' }
      });

      const failedLogs = await this.auditLogRepository.find({
        where: {
          action: 'instance_failed',
          createdAt: Between(fromDate, toDate)
        },
        order: { createdAt: 'DESC' }
      });

      const totalExecutions = executionLogs.length + failedLogs.length;
      const completedExecutions = executionLogs.length;
      const failedExecutions = failedLogs.length;
      const successRate = totalExecutions > 0 ? (completedExecutions / totalExecutions) * 100 : 0;

      // Calculate average execution time
      const logsWithDuration = executionLogs.filter(log => log.details?.duration);
      const averageExecutionTime = logsWithDuration.length > 0 
        ? logsWithDuration.reduce((sum, log) => sum + (log.details.duration || 0), 0) / logsWithDuration.length
        : 0;

      // Get slowest executions
      const slowestExecutions = logsWithDuration
        .sort((a, b) => (b.details?.duration || 0) - (a.details?.duration || 0))
        .slice(0, 10)
        .map(log => this.mapToResponseDto(log));

      // Calculate daily performance - only if we have valid dates
      let dailyPerformance: { date: string; avgTime: number; count: number }[] = [];
      try {
        dailyPerformance = await this.calculateDailyPerformance(fromDate);
      } catch (error) {
        console.warn('Error calculating daily performance:', error);
        dailyPerformance = [];
      }

      return {
        totalExecutions,
        completedExecutions,
        failedExecutions,
        successRate: Math.round(successRate * 100) / 100,
        averageExecutionTime: Math.round(averageExecutionTime),
        slowestExecutions,
        dailyPerformance
      };
    } catch (error) {
      console.warn('Error in getPerformanceMetrics:', error);
      return {
        totalExecutions: 0,
        completedExecutions: 0,
        failedExecutions: 0,
        successRate: 0,
        averageExecutionTime: 0,
        slowestExecutions: [],
        dailyPerformance: []
      };
    }
  }

  async createSystemLog(
    action: ActionType,
    description: string,
    userId: string = 'system',
    userName: string = 'System',
    details?: any
  ): Promise<AuditLog> {
    const auditLog = this.auditLogRepository.create({
      action,
      description,
      context: {},
      details,
      userId,
      userName,
      userRole: 'system',
      severity: action.includes('error') ? 'error' : 
                action.includes('warning') ? 'warning' : 'info'
    });

    return this.auditLogRepository.save(auditLog);
  }

  async createSecurityLog(
    action: ActionType,
    description: string,
    userId: string,
    userName: string,
    ipAddress?: string,
    userAgent?: string,
    details?: any
  ): Promise<AuditLog> {
    const auditLog = this.auditLogRepository.create({
      action,
      description,
      context: { userId, ipAddress, userAgent },
      details,
      userId,
      userName,
      userRole: 'unknown',
      ipAddress,
      userAgent,
      severity: 'error'
    });

    return this.auditLogRepository.save(auditLog);
  }

  async createPerformanceLog(
    action: ActionType,
    description: string,
    duration: number,
    userId: string,
    userName: string,
    context?: LogContext,
    details?: any
  ): Promise<AuditLog> {
    const auditLog = this.auditLogRepository.create({
      action,
      description,
      context: context || {},
      details: { ...details, duration },
      userId,
      userName,
      severity: duration > 5000 ? 'warning' : 'info'
    });

    return this.auditLogRepository.save(auditLog);
  }

  async getSystemHealth(): Promise<{
    totalLogs: number;
    errorRate: number;
    recentErrors: number;
    systemStatus: 'healthy' | 'warning' | 'critical';
    recommendations: string[];
  }> {
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Get total logs in last 24 hours
    const totalLogs = await this.auditLogRepository.count({
      where: {
        createdAt: Between(last24Hours, now)
      }
    });

    // Get error logs in last 24 hours
    const errorLogs = await this.auditLogRepository.count({
      where: {
        severity: 'error',
        createdAt: Between(last24Hours, now)
      }
    });

    // Get recent errors (last hour)
    const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
    const recentErrors = await this.auditLogRepository.count({
      where: {
        severity: 'error',
        createdAt: Between(lastHour, now)
      }
    });

    const errorRate = totalLogs > 0 ? (errorLogs / totalLogs) * 100 : 0;

    // Determine system status
    let systemStatus: 'healthy' | 'warning' | 'critical';
    const recommendations: string[] = [];

    if (errorRate < 5 && recentErrors < 10) {
      systemStatus = 'healthy';
    } else if (errorRate < 15 && recentErrors < 50) {
      systemStatus = 'warning';
      recommendations.push('Monitor error rates closely');
    } else {
      systemStatus = 'critical';
      recommendations.push('Immediate attention required');
      recommendations.push('Check system logs for root cause');
    }

    if (recentErrors > 20) {
      recommendations.push('High error rate detected - investigate immediately');
    }

    return {
      totalLogs,
      errorRate: Math.round(errorRate * 100) / 100,
      recentErrors,
      systemStatus,
      recommendations
    };
  }

  private async calculateFilterSummary(queryDto: AuditLogQueryDto): Promise<any> {
    const baseQuery = this.auditLogRepository.createQueryBuilder('log');

    // Apply same filters as main query (except pagination)
    if (queryDto.templateId) {
      baseQuery.andWhere("log.context->>'templateId' = :templateId", { templateId: queryDto.templateId });
    }
    if (queryDto.instanceId) {
      baseQuery.andWhere("log.context->>'instanceId' = :instanceId", { instanceId: queryDto.instanceId });
    }
    if (queryDto.userId) {
      baseQuery.andWhere('log.userId = :userId', { userId: queryDto.userId });
    }
    if (queryDto.fromDate && queryDto.toDate) {
      // Validate dates before using them
      const fromDate = new Date(queryDto.fromDate);
      const toDate = new Date(queryDto.toDate);
      
      if (!isNaN(fromDate.getTime()) && !isNaN(toDate.getTime())) {
        baseQuery.andWhere('log.createdAt BETWEEN :fromDate AND :toDate', {
          fromDate,
          toDate
        });
      }
    }
    if (queryDto.search) {
      baseQuery.andWhere(
        '(log.description ILIKE :search OR log.userName ILIKE :search)',
        { search: `%${queryDto.search}%` }
      );
    }

    // Get severity counts
    const severityCounts = await baseQuery
      .clone()
      .select('log.severity', 'severity')
      .addSelect('COUNT(*)', 'count')
      .groupBy('log.severity')
      .getRawMany();

    const totalErrors = parseInt(severityCounts.find(s => s.severity === 'error')?.count || '0');
    const totalWarnings = parseInt(severityCounts.find(s => s.severity === 'warning')?.count || '0');
    const totalSuccess = parseInt(severityCounts.find(s => s.severity === 'success')?.count || '0');
    const totalInfo = parseInt(severityCounts.find(s => s.severity === 'info')?.count || '0');

    // Get unique users count
    const uniqueUsersResult = await baseQuery
      .clone()
      .select('COUNT(DISTINCT log.userId)', 'count')
      .getRawOne();
    const uniqueUsers = parseInt(uniqueUsersResult.count) || 0;

    // Get date range
    const dateRangeResult = await baseQuery
      .clone()
      .select('MIN(log.createdAt)', 'minDate')
      .addSelect('MAX(log.createdAt)', 'maxDate')
      .getRawOne();

    return {
      totalErrors,
      totalWarnings,
      totalSuccess,
      totalInfo,
      uniqueUsers,
      dateRange: {
        from: dateRangeResult.minDate || new Date(),
        to: dateRangeResult.maxDate || new Date()
      }
    };
  }

  private async calculateDailyPerformance(fromDate: Date): Promise<{ date: string; avgTime: number; count: number }[]> {
    // Validate the fromDate
    if (!fromDate || isNaN(fromDate.getTime())) {
      console.warn('Invalid fromDate provided to calculateDailyPerformance');
      return [];
    }

    try {
      const result = await this.auditLogRepository
        .createQueryBuilder('log')
        .select('DATE(log.createdAt)', 'date')
        .addSelect('AVG(CAST(log.details->>\'duration\' AS DECIMAL))', 'avgTime')
        .addSelect('COUNT(*)', 'count')
        .where('log.createdAt >= :fromDate', { fromDate })
        .andWhere('log.action = :action', { action: 'instance_completed' })
        .andWhere('log.details->>\'duration\' IS NOT NULL')
        .andWhere('log.details->>\'duration\' != \'\'')
        .groupBy('DATE(log.createdAt)')
        .orderBy('DATE(log.createdAt)', 'ASC')
        .getRawMany();

      return result.map(row => ({
        date: row.date,
        avgTime: parseFloat(row.avgTime) || 0,
        count: parseInt(row.count) || 0
      }));
    } catch (error) {
      console.warn('Error in calculateDailyPerformance:', error);
      return [];
    }
  }

  private mapToResponseDto(log: AuditLog): AuditLogResponseDto {
    return {
      id: log.id,
      action: log.action,
      description: log.description,
      context: log.context,
      details: log.details,
      userId: log.userId,
      userName: log.userName,
      userRole: log.userRole,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      sessionId: log.sessionId,
      severity: log.severity,
      createdAt: log.createdAt,
      isError: log.isError,
      isWarning: log.isWarning,
      isSuccess: log.isSuccess,
      formattedMessage: log.formattedMessage
    };
  }
} 