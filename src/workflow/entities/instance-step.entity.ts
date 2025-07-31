import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { WorkflowInstance } from './workflow-instance.entity';

export type StepStatus = 'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'cancelled';

export type StepExecutionState = 'pending' | 'running' | 'completed' | 'failed' | 'skipped' | 'cancelled';

export interface StepExecution {
  startedAt?: Date;
  completedAt?: Date;
  duration?: number;
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  webhookResponse?: {
    status: number;
    headers: Record<string, string>;
    body: any;
    timestamp: Date;
  };
}

export interface StepError {
  code: string;
  message: string;
  timestamp: Date;
  attempt: number;
  maxAttempts: number;
  stackTrace?: string;
  context?: Record<string, any>;
  webhookError?: {
    statusCode: number;
    responseBody: string;
    timeout?: boolean;
  };
}

export interface StepMetrics {
  executionTime: number;
  retryCount: number;
  successRate: number;
  resourceUsage: {
    cpu: number;
    memory: number;
    network: number;
  };
  performanceScore: number; // 0-100
}

export interface StepAssignment {
  assignedTo: string;
  assignedBy: string;
  assignedAt: Date;
  role: string;
  notificationSent: boolean;
}

@Entity('instance_steps')
export class InstanceStep {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ type: 'enum', enum: ['pending', 'running', 'completed', 'failed', 'skipped', 'cancelled'] })
  status!: StepStatus;

  // Phase 4: Enhanced step execution state
  @Column({ type: 'enum', enum: ['pending', 'running', 'completed', 'failed', 'skipped', 'cancelled'], default: 'pending' })
  executionState!: StepExecutionState;

  @Column({ type: 'int' })
  order!: number;

  @Column({ length: 100 })
  role!: string;

  @Column({ length: 500, nullable: true })
  triggerUrl!: string;

  @Column({ type: 'json', nullable: true })
  execution!: StepExecution;

  // Phase 4: Enhanced error handling
  @Column({ type: 'json', nullable: true })
  stepError?: StepError;

  // Phase 4: Performance metrics
  @Column({ type: 'json', nullable: true })
  stepMetrics?: StepMetrics;

  @Column({ type: 'json', nullable: true })
  assignment?: StepAssignment;

  @Column({ type: 'json', nullable: true })
  inputData?: Record<string, any>;

  @Column({ type: 'json', nullable: true })
  outputData?: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  // Phase 4: Execution control
  @Column({ default: 0 })
  retryCount!: number;

  @Column({ default: 3 })
  maxRetries!: number;

  @Column({ type: 'timestamp', nullable: true })
  executionStartTime?: Date;

  @Column({ type: 'timestamp', nullable: true })
  executionEndTime?: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastRetryTime?: Date;

  @ManyToOne(() => WorkflowInstance, instance => instance.steps, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'instanceId' })
  instance!: WorkflowInstance;

  @Column('uuid')
  instanceId!: string;

  @Column({ length: 255, nullable: true })
  templateStepId!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  startedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt!: Date;

  // Computed properties
  get isCompleted(): boolean {
    return this.status === 'completed' && this.executionState === 'completed';
  }

  get isFailed(): boolean {
    return this.status === 'failed' && this.executionState === 'failed';
  }

  get isRunning(): boolean {
    return this.status === 'running' && this.executionState === 'running';
  }

  get isPending(): boolean {
    return this.status === 'pending' && this.executionState === 'pending';
  }

  get isSkipped(): boolean {
    return this.status === 'skipped' && this.executionState === 'skipped';
  }

  get canBeRetried(): boolean {
    return this.executionState === 'failed' && this.retryCount < this.maxRetries;
  }

  get canBeSkipped(): boolean {
    return ['pending', 'running'].includes(this.executionState);
  }

  get canBeTriggered(): boolean {
    return this.executionState === 'pending';
  }

  get duration(): number {
    if (!this.executionStartTime) return 0;
    const endTime = this.executionEndTime || new Date();
    return endTime.getTime() - this.executionStartTime.getTime();
  }

  get hasValidWebhook(): boolean {
    return !!(this.triggerUrl && this.triggerUrl.startsWith('http'));
  }

  get performanceScore(): number {
    return this.stepMetrics?.performanceScore || 0;
  }

  // Phase 4: Step execution control methods
  startExecution(): void {
    this.executionState = 'running';
    this.status = 'running';
    this.executionStartTime = new Date();
    this.startedAt = new Date();
  }

  completeExecution(outputData?: Record<string, any>): void {
    this.executionState = 'completed';
    this.status = 'completed';
    this.executionEndTime = new Date();
    this.completedAt = new Date();
    if (outputData) {
      this.outputData = outputData;
    }
  }

  failExecution(error: StepError): void {
    this.executionState = 'failed';
    this.status = 'failed';
    this.stepError = error;
    this.executionEndTime = new Date();
  }

  skipExecution(): void {
    this.executionState = 'skipped';
    this.status = 'skipped';
    this.executionEndTime = new Date();
  }

  retryExecution(): void {
    this.retryCount++;
    this.executionState = 'pending';
    this.status = 'pending';
    this.stepError = undefined;
    this.lastRetryTime = new Date();
    this.executionStartTime = undefined;
    this.executionEndTime = undefined;
  }

  cancelExecution(): void {
    this.executionState = 'cancelled';
    this.status = 'cancelled';
    this.executionEndTime = new Date();
  }
} 