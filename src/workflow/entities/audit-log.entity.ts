import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

export type ActionType = 
  | 'template_created' | 'template_updated' | 'template_deleted' | 'template_activated' | 'template_deactivated'
  | 'instance_created' | 'instance_started' | 'instance_completed' | 'instance_failed' | 'instance_cancelled'
  | 'instance_paused' | 'instance_resumed' | 'instance_retried'
  | 'step_started' | 'step_completed' | 'step_failed' | 'step_skipped' | 'step_assigned'
  | 'user_login' | 'user_logout' | 'role_assigned' | 'role_removed'
  | 'webhook_triggered' | 'webhook_failed' | 'validation_performed'
  | 'system_error' | 'system_warning' | 'system_info';

export interface LogContext {
  templateId?: string;
  templateName?: string;
  instanceId?: string;
  instanceName?: string;
  stepId?: string;
  stepName?: string;
  projectId?: string;
  projectName?: string;
  userId?: string;
  userRole?: string;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  webhookUrl?: string;
}

export interface LogDetails {
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  errorMessage?: string;
  stackTrace?: string;
  duration?: number;
  webhookUrl?: string;
  webhookResponse?: any;
  validationResults?: any;
  additionalData?: Record<string, any>;
  // Webhook validation specific properties
  method?: string;
  statusCode?: number;
  responseTime?: number;
  isValid?: boolean;
  error?: any;
}

@Entity('audit_logs')
@Index(['action', 'createdAt'])
@Index(['userId', 'createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'enum', enum: [
    'template_created', 'template_updated', 'template_deleted', 'template_activated', 'template_deactivated',
    'instance_created', 'instance_started', 'instance_completed', 'instance_failed', 'instance_cancelled',
    'instance_paused', 'instance_resumed', 'instance_retried',
    'step_started', 'step_completed', 'step_failed', 'step_skipped', 'step_assigned',
    'user_login', 'user_logout', 'role_assigned', 'role_removed',
    'webhook_triggered', 'webhook_failed', 'validation_performed',
    'system_error', 'system_warning', 'system_info'
  ]})
  action!: ActionType;

  @Column({ length: 255 })
  description!: string;

  @Column({ type: 'json' })
  context!: LogContext;

  @Column({ type: 'json', nullable: true })
  details!: LogDetails;

  @Column({ length: 255 })
  userId!: string;

  @Column({ length: 255 })
  userName!: string;

  @Column({ length: 100, nullable: true })
  userRole!: string;

  @Column({ length: 45, nullable: true })
  ipAddress!: string;

  @Column({ length: 500, nullable: true })
  userAgent!: string;

  @Column({ length: 255, nullable: true })
  sessionId!: string;

  @Column({ type: 'enum', enum: ['info', 'warning', 'error', 'success'], default: 'info' })
  severity!: 'info' | 'warning' | 'error' | 'success';

  @CreateDateColumn()
  createdAt!: Date;

  // Computed properties
  get isError(): boolean {
    return this.severity === 'error';
  }

  get isWarning(): boolean {
    return this.severity === 'warning';
  }

  get isSuccess(): boolean {
    return this.severity === 'success';
  }

  get formattedMessage(): string {
    return `${this.userName} ${this.description}`;
  }

  // Static factory methods
  static createTemplateLog(action: ActionType, templateId: string, templateName: string, userId: string, userName: string, description: string, details?: LogDetails): Partial<AuditLog> {
    return {
      action,
      description,
      context: { templateId, templateName },
      details,
      userId,
      userName,
      severity: action.includes('failed') || action.includes('error') ? 'error' : 
                action.includes('deleted') || action.includes('cancelled') ? 'warning' : 'success'
    };
  }

  static createInstanceLog(action: ActionType, instanceId: string, instanceName: string, templateId: string, userId: string, userName: string, description: string, details?: LogDetails): Partial<AuditLog> {
    return {
      action,
      description,
      context: { instanceId, instanceName, templateId },
      details,
      userId,
      userName,
      severity: action.includes('failed') || action.includes('error') ? 'error' : 
                action.includes('cancelled') ? 'warning' : 'success'
    };
  }

  static createStepLog(action: ActionType, stepId: string, stepName: string, instanceId: string, userId: string, userName: string, description: string, details?: LogDetails): Partial<AuditLog> {
    return {
      action,
      description,
      context: { stepId, stepName, instanceId },
      details,
      userId,
      userName,
      severity: action.includes('failed') || action.includes('error') ? 'error' : 'success'
    };
  }
} 