import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { PolicyTemplate } from './template.entity';
import { InstanceStep } from './instance-step.entity';

export type InstanceStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | 'paused';

export type ExecutionState = 'pending' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled';

export interface InstanceContext {
  projectId?: string;
  projectName?: string;
  initiatedBy: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  environment: 'development' | 'staging' | 'production';
  metadata?: Record<string, any>;
}

export interface ExecutionStats {
  totalSteps: number;
  completedSteps: number;
  failedSteps: number;
  skippedSteps: number;
  startedAt?: Date;
  completedAt?: Date;
  duration?: number; // in milliseconds
}

export interface ExecutionError {
  code: string;
  message: string;
  stepId?: string;
  stepName?: string;
  timestamp: Date;
  retryCount: number;
  maxRetries: number;
  stackTrace?: string;
  context?: Record<string, any>;
}

export interface ExecutionMetrics {
  totalExecutionTime: number;
  averageStepTime: number;
  slowestStep?: {
    stepId: string;
    stepName: string;
    duration: number;
  };
  fastestStep?: {
    stepId: string;
    stepName: string;
    duration: number;
  };
  resourceUsage: {
    cpu: number;
    memory: number;
    network: number;
  };
  performanceScore: number; // 0-100
}

export interface RetryPolicy {
  maxRetries: number;
  retryDelay: number; // in milliseconds
  backoffMultiplier: number;
  retryOnErrors: string[];
}

@Entity('workflow_instances')
export class WorkflowInstance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 255 })
  name!: string;

  @Column({ type: 'enum', enum: ['pending', 'running', 'completed', 'failed', 'cancelled', 'paused'] })
  status!: InstanceStatus;

  // Phase 4: Enhanced execution state
  @Column({ type: 'enum', enum: ['pending', 'running', 'paused', 'completed', 'failed', 'cancelled'], default: 'pending' })
  executionState!: ExecutionState;

  @Column({ type: 'json' })
  context!: InstanceContext;

  @Column({ type: 'json', nullable: true })
  executionStats!: ExecutionStats;

  @Column({ type: 'text', nullable: true })
  errorMessage!: string;

  // Phase 4: Enhanced error handling
  @Column({ type: 'json', nullable: true })
  executionError?: ExecutionError;

  @Column({ type: 'json', nullable: true })
  variables?: Record<string, any>;

  // Phase 4: Performance metrics
  @Column({ type: 'json', nullable: true })
  executionMetrics?: ExecutionMetrics;

  // Phase 4: Retry policy
  @Column({ type: 'json', nullable: true })
  retryPolicy?: RetryPolicy;

  @Column({ default: 0 })
  retryCount!: number;

  @Column({ default: 3 })
  maxRetries!: number;

  // Phase 4: Execution control
  @Column({ default: 0 })
  currentStepIndex!: number;

  @Column({ type: 'timestamp', nullable: true })
  executionStartTime?: Date;

  @Column({ type: 'timestamp', nullable: true })
  executionEndTime?: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastPauseTime?: Date;

  @Column({ type: 'timestamp', nullable: true })
  lastResumeTime?: Date;

  @ManyToOne(() => PolicyTemplate, { eager: true })
  @JoinColumn({ name: 'templateId' })
  template!: PolicyTemplate;

  @Column('uuid')
  templateId!: string;

  @Column({ length: 255 })
  createdBy!: string;

  @Column({ length: 255, nullable: true })
  assignedTo!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  startedAt!: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt!: Date;

  @OneToMany(() => InstanceStep, step => step.instance, { cascade: true })
  steps!: InstanceStep[];

  // Computed properties
  get progressPercentage(): number {
    if (!this.executionStats || this.executionStats.totalSteps === 0) return 0;
    return Math.round((this.executionStats.completedSteps / this.executionStats.totalSteps) * 100);
  }

  get isRunning(): boolean {
    return this.status === 'running' && this.executionState === 'running';
  }

  get isCompleted(): boolean {
    return this.status === 'completed' && this.executionState === 'completed';
  }

  get isFailed(): boolean {
    return this.status === 'failed' && this.executionState === 'failed';
  }

  get isPaused(): boolean {
    return this.executionState === 'paused';
  }

  get canBeCancelled(): boolean {
    return ['pending', 'running', 'paused'].includes(this.executionState);
  }

  get canBePaused(): boolean {
    return this.executionState === 'running';
  }

  get canBeResumed(): boolean {
    return this.executionState === 'paused';
  }

  get duration(): number {
    if (!this.executionStartTime) return 0;
    const endTime = this.executionEndTime || new Date();
    return endTime.getTime() - this.executionStartTime.getTime();
  }

  get currentStep(): InstanceStep | undefined {
    return this.steps[this.currentStepIndex];
  }

  get nextStep(): InstanceStep | undefined {
    return this.steps[this.currentStepIndex + 1];
  }

  get hasMoreSteps(): boolean {
    return this.currentStepIndex < this.steps.length - 1;
  }

  get canRetry(): boolean {
    return this.retryCount < this.maxRetries && this.executionState === 'failed';
  }

  get performanceScore(): number {
    return this.executionMetrics?.performanceScore || 0;
  }

  // Phase 4: Execution control methods
  startExecution(): void {
    this.executionState = 'running';
    this.status = 'running';
    this.executionStartTime = new Date();
    this.currentStepIndex = 0;
  }

  pauseExecution(): void {
    this.executionState = 'paused';
    this.status = 'paused';
    this.lastPauseTime = new Date();
  }

  resumeExecution(): void {
    this.executionState = 'running';
    this.status = 'running';
    this.lastResumeTime = new Date();
  }

  completeExecution(): void {
    this.executionState = 'completed';
    this.status = 'completed';
    this.executionEndTime = new Date();
  }

  failExecution(error: ExecutionError): void {
    this.executionState = 'failed';
    this.status = 'failed';
    this.executionError = error;
    this.executionEndTime = new Date();
  }

  cancelExecution(): void {
    this.executionState = 'cancelled';
    this.status = 'cancelled';
    this.executionEndTime = new Date();
  }

  retryExecution(): void {
    this.retryCount++;
    this.executionState = 'pending';
    this.status = 'pending';
    this.executionError = undefined;
    this.currentStepIndex = 0;
    this.executionStartTime = undefined;
    this.executionEndTime = undefined;
  }
} 