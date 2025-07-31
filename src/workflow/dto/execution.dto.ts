import { IsString, IsOptional, IsObject, IsUUID, IsEnum, IsNumber, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ExecutionState {
  PENDING = 'pending',
  RUNNING = 'running',
  PAUSED = 'paused',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export enum StepExecutionState {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  SKIPPED = 'skipped',
  CANCELLED = 'cancelled'
}

export class StartExecutionDto {
  @ApiPropertyOptional({ description: 'Execution variables' })
  @IsOptional()
  @IsObject()
  variables?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Execution metadata' })
  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class ExecutionResultDto {
  @ApiProperty({ description: 'Whether the execution was successful' })
  @IsBoolean()
  success!: boolean;

  @ApiProperty({ description: 'Instance UUID' })
  @IsUUID()
  instanceId!: string;

  @ApiProperty({ description: 'Current step index' })
  @IsNumber()
  currentStepIndex!: number;

  @ApiProperty({ description: 'Total number of steps' })
  @IsNumber()
  totalSteps!: number;

  @ApiProperty({ description: 'Number of completed steps' })
  @IsNumber()
  completedSteps!: number;

  @ApiProperty({ description: 'Number of failed steps' })
  @IsNumber()
  failedSteps!: number;

  @ApiProperty({ description: 'Current execution state', enum: ExecutionState })
  @IsEnum(ExecutionState)
  executionState!: ExecutionState;

  @ApiPropertyOptional({ description: 'Execution error details' })
  @IsOptional()
  @IsObject()
  error?: {
    code: string;
    message: string;
    timestamp: Date;
    retryCount: number;
    maxRetries: number;
    stackTrace?: string;
    context?: Record<string, any>;
  };

  @ApiPropertyOptional({ description: 'Execution performance metrics' })
  @IsOptional()
  @IsObject()
  metrics?: {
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
    performanceScore: number;
  };

  @ApiProperty({ description: 'Result message' })
  @IsString()
  message!: string;
}

export class StepExecutionResultDto {
  @ApiProperty({ description: 'Whether the step execution was successful' })
  @IsBoolean()
  success!: boolean;

  @ApiProperty({ description: 'Step UUID' })
  @IsUUID()
  stepId!: string;

  @ApiProperty({ description: 'Step name' })
  @IsString()
  stepName!: string;

  @ApiProperty({ description: 'Step execution state', enum: StepExecutionState })
  @IsEnum(StepExecutionState)
  executionState!: StepExecutionState;

  @ApiProperty({ description: 'Step execution duration in milliseconds' })
  @IsNumber()
  duration!: number;

  @ApiPropertyOptional({ description: 'Step error details' })
  @IsOptional()
  @IsObject()
  error?: {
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
  };

  @ApiPropertyOptional({ description: 'Step output data' })
  @IsOptional()
  @IsObject()
  outputData?: Record<string, any>;

  @ApiProperty({ description: 'Result message' })
  @IsString()
  message!: string;
}

export class ExecutionStatusDto {
  @ApiProperty({ description: 'Instance UUID' })
  @IsUUID()
  instanceId!: string;

  @ApiProperty({ description: 'Instance name' })
  @IsString()
  instanceName!: string;

  @ApiProperty({ description: 'Current execution state', enum: ExecutionState })
  @IsEnum(ExecutionState)
  executionState!: ExecutionState;

  @ApiProperty({ description: 'Current step index' })
  @IsNumber()
  currentStepIndex!: number;

  @ApiProperty({ description: 'Total number of steps' })
  @IsNumber()
  totalSteps!: number;

  @ApiProperty({ description: 'Number of completed steps' })
  @IsNumber()
  completedSteps!: number;

  @ApiProperty({ description: 'Number of failed steps' })
  @IsNumber()
  failedSteps!: number;

  @ApiProperty({ description: 'Progress percentage' })
  @IsNumber()
  progressPercentage!: number;

  @ApiProperty({ description: 'Execution duration in milliseconds' })
  @IsNumber()
  duration!: number;

  @ApiProperty({ description: 'Whether execution can be cancelled' })
  @IsBoolean()
  canBeCancelled!: boolean;

  @ApiProperty({ description: 'Whether execution can be paused' })
  @IsBoolean()
  canBePaused!: boolean;

  @ApiProperty({ description: 'Whether execution can be resumed' })
  @IsBoolean()
  canBeResumed!: boolean;

  @ApiProperty({ description: 'Whether execution can be retried' })
  @IsBoolean()
  canRetry!: boolean;

  @ApiPropertyOptional({ description: 'Current step details' })
  @IsOptional()
  @IsObject()
  currentStep?: {
    id: string;
    name: string;
    status: StepExecutionState;
    duration: number;
  };

  @ApiPropertyOptional({ description: 'Next step details' })
  @IsOptional()
  @IsObject()
  nextStep?: {
    id: string;
    name: string;
    status: StepExecutionState;
  };

  @ApiProperty({ description: 'Whether there are more steps to execute' })
  @IsBoolean()
  hasMoreSteps!: boolean;

  @ApiPropertyOptional({ description: 'Performance score (0-100)' })
  @IsOptional()
  @IsNumber()
  performanceScore?: number;
}

export class StepStatusDto {
  @ApiProperty({ description: 'Step UUID' })
  @IsUUID()
  stepId!: string;

  @ApiProperty({ description: 'Step name' })
  @IsString()
  stepName!: string;

  @ApiProperty({ description: 'Step execution state', enum: StepExecutionState })
  @IsEnum(StepExecutionState)
  executionState!: StepExecutionState;

  @ApiProperty({ description: 'Step order in workflow' })
  @IsNumber()
  order!: number;

  @ApiProperty({ description: 'Step role' })
  @IsString()
  role!: string;

  @ApiPropertyOptional({ description: 'Step trigger URL' })
  @IsOptional()
  @IsString()
  triggerUrl?: string;

  @ApiProperty({ description: 'Step execution duration in milliseconds' })
  @IsNumber()
  duration!: number;

  @ApiProperty({ description: 'Step retry count' })
  @IsNumber()
  retryCount!: number;

  @ApiProperty({ description: 'Step max retries' })
  @IsNumber()
  maxRetries!: number;

  @ApiProperty({ description: 'Whether step can be retried' })
  @IsBoolean()
  canBeRetried!: boolean;

  @ApiProperty({ description: 'Whether step can be skipped' })
  @IsBoolean()
  canBeSkipped!: boolean;

  @ApiProperty({ description: 'Whether step can be triggered' })
  @IsBoolean()
  canBeTriggered!: boolean;

  @ApiProperty({ description: 'Whether step has valid webhook' })
  @IsBoolean()
  hasValidWebhook!: boolean;

  @ApiPropertyOptional({ description: 'Step performance score (0-100)' })
  @IsOptional()
  @IsNumber()
  performanceScore?: number;

  @ApiPropertyOptional({ description: 'Step input data' })
  @IsOptional()
  @IsObject()
  inputData?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Step output data' })
  @IsOptional()
  @IsObject()
  outputData?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Step error details' })
  @IsOptional()
  @IsObject()
  error?: {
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
  };
} 