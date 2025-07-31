import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowInstance, ExecutionState, ExecutionError, ExecutionMetrics, RetryPolicy } from '../entities/workflow-instance.entity';
import { InstanceStep, StepExecutionState, StepError, StepMetrics } from '../entities/instance-step.entity';
import { AuditService } from './audit.service';

export interface ExecutionContext {
  instanceId: string;
  userId: string;
  userName: string;
  variables?: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface ExecutionResult {
  success: boolean;
  instanceId: string;
  currentStepIndex: number;
  totalSteps: number;
  completedSteps: number;
  failedSteps: number;
  executionState: ExecutionState;
  error?: ExecutionError;
  metrics?: ExecutionMetrics;
  message: string;
}

export interface StepExecutionResult {
  success: boolean;
  stepId: string;
  stepName: string;
  executionState: StepExecutionState;
  duration: number;
  error?: StepError;
  outputData?: Record<string, any>;
  message: string;
}

@Injectable()
export class WorkflowExecutionEngine {
  private readonly logger = new Logger(WorkflowExecutionEngine.name);

  constructor(
    @InjectRepository(WorkflowInstance)
    private instanceRepository: Repository<WorkflowInstance>,
    @InjectRepository(InstanceStep)
    private stepRepository: Repository<InstanceStep>,
    private auditService: AuditService,
  ) {}

  async startExecution(instanceId: string, context: ExecutionContext): Promise<ExecutionResult> {
    const instance = await this.getInstanceWithSteps(instanceId);
    
    if (!instance.canBeCancelled) {
      throw new BadRequestException(`Instance ${instanceId} cannot be started in current state: ${instance.executionState}`);
    }

    try {
      // Start execution
      instance.startExecution();
      await this.instanceRepository.save(instance);

      // Log execution start
      await this.auditService.createSystemLog(
        'instance_started',
        `Started execution of workflow instance '${instance.name}'`,
        context.userId,
        context.userName,
        { instanceId, instanceName: instance.name }
      );

      // Start first step
      const firstStep = instance.steps[0];
      if (firstStep) {
        await this.executeStep(firstStep, context);
      }

      return this.createExecutionResult(instance, 'Execution started successfully');
    } catch (error: any) {
      const executionError: ExecutionError = {
        code: 'EXECUTION_START_FAILED',
        message: error.message,
        timestamp: new Date(),
        retryCount: 0,
        maxRetries: instance.maxRetries,
        stackTrace: error.stack,
        context: { instanceId, userId: context.userId }
      };

      instance.failExecution(executionError);
      await this.instanceRepository.save(instance);

      return this.createExecutionResult(instance, 'Execution start failed', executionError);
    }
  }

  async pauseExecution(instanceId: string, context: ExecutionContext): Promise<ExecutionResult> {
    const instance = await this.getInstanceWithSteps(instanceId);
    
    if (!instance.canBePaused) {
      throw new BadRequestException(`Instance ${instanceId} cannot be paused in current state: ${instance.executionState}`);
    }

    instance.pauseExecution();
    await this.instanceRepository.save(instance);

    // Pause current step if running
    const currentStep = instance.currentStep;
    if (currentStep && currentStep.isRunning) {
      currentStep.cancelExecution();
      await this.stepRepository.save(currentStep);
    }

    await this.auditService.createSystemLog(
      'instance_paused',
      `Paused execution of workflow instance '${instance.name}'`,
      context.userId,
      context.userName,
      { instanceId, instanceName: instance.name }
    );

    return this.createExecutionResult(instance, 'Execution paused successfully');
  }

  async resumeExecution(instanceId: string, context: ExecutionContext): Promise<ExecutionResult> {
    const instance = await this.getInstanceWithSteps(instanceId);
    
    if (!instance.canBeResumed) {
      throw new BadRequestException(`Instance ${instanceId} cannot be resumed in current state: ${instance.executionState}`);
    }

    instance.resumeExecution();
    await this.instanceRepository.save(instance);

    // Resume current step
    const currentStep = instance.currentStep;
    if (currentStep && currentStep.isPending) {
      await this.executeStep(currentStep, context);
    }

    await this.auditService.createSystemLog(
      'instance_resumed',
      `Resumed execution of workflow instance '${instance.name}'`,
      context.userId,
      context.userName,
      { instanceId, instanceName: instance.name }
    );

    return this.createExecutionResult(instance, 'Execution resumed successfully');
  }

  async cancelExecution(instanceId: string, context: ExecutionContext): Promise<ExecutionResult> {
    const instance = await this.getInstanceWithSteps(instanceId);
    
    if (!instance.canBeCancelled) {
      throw new BadRequestException(`Instance ${instanceId} cannot be cancelled in current state: ${instance.executionState}`);
    }

    instance.cancelExecution();
    await this.instanceRepository.save(instance);

    // Cancel current step if running
    const currentStep = instance.currentStep;
    if (currentStep && currentStep.isRunning) {
      currentStep.cancelExecution();
      await this.stepRepository.save(currentStep);
    }

    await this.auditService.createSystemLog(
      'instance_cancelled',
      `Cancelled execution of workflow instance '${instance.name}'`,
      context.userId,
      context.userName,
      { instanceId, instanceName: instance.name }
    );

    return this.createExecutionResult(instance, 'Execution cancelled successfully');
  }

  async retryExecution(instanceId: string, context: ExecutionContext): Promise<ExecutionResult> {
    const instance = await this.getInstanceWithSteps(instanceId);
    
    if (!instance.canRetry) {
      throw new BadRequestException(`Instance ${instanceId} cannot be retried. Retry count: ${instance.retryCount}/${instance.maxRetries}`);
    }

    instance.retryExecution();
    await this.instanceRepository.save(instance);

    // Reset all steps to pending
    for (const step of instance.steps) {
      step.retryExecution();
      await this.stepRepository.save(step);
    }

    await this.auditService.createSystemLog(
      'instance_retried',
      `Retried execution of workflow instance '${instance.name}' (attempt ${instance.retryCount})`,
      context.userId,
      context.userName,
      { instanceId, instanceName: instance.name, retryCount: instance.retryCount }
    );

    return this.createExecutionResult(instance, 'Execution retry initiated successfully');
  }

  async executeStep(step: InstanceStep, context: ExecutionContext): Promise<StepExecutionResult> {
    if (!step.canBeTriggered) {
      throw new BadRequestException(`Step ${step.id} cannot be triggered in current state: ${step.executionState}`);
    }

    const startTime = Date.now();
    step.startExecution();
    await this.stepRepository.save(step);

    try {
      // Simulate step execution (in real implementation, this would call webhooks, APIs, etc.)
      await this.simulateStepExecution(step, context);

      const duration = Date.now() - startTime;
      step.completeExecution({ result: 'success', duration });
      await this.stepRepository.save(step);

      // Update instance progress
      await this.updateInstanceProgress(step.instanceId);

      await this.auditService.createSystemLog(
        'step_completed',
        `Completed step '${step.name}' in instance '${step.instance.name}'`,
        context.userId,
        context.userName,
        { 
          instanceId: step.instanceId, 
          stepId: step.id, 
          stepName: step.name,
          duration 
        }
      );

      return {
        success: true,
        stepId: step.id,
        stepName: step.name,
        executionState: step.executionState,
        duration,
        outputData: step.outputData,
        message: 'Step executed successfully'
      };

    } catch (error: any) {
      const duration = Date.now() - startTime;
      const stepError: StepError = {
        code: 'STEP_EXECUTION_FAILED',
        message: error.message,
        timestamp: new Date(),
        attempt: step.retryCount + 1,
        maxAttempts: step.maxRetries,
        stackTrace: error.stack,
        context: { stepId: step.id, stepName: step.name }
      };

      step.failExecution(stepError);
      await this.stepRepository.save(step);

      await this.auditService.createSystemLog(
        'step_failed',
        `Failed step '${step.name}' in instance '${step.instance.name}': ${error.message}`,
        context.userId,
        context.userName,
        { 
          instanceId: step.instanceId, 
          stepId: step.id, 
          stepName: step.name,
          error: stepError 
        }
      );

      return {
        success: false,
        stepId: step.id,
        stepName: step.name,
        executionState: step.executionState,
        duration,
        error: stepError,
        message: 'Step execution failed'
      };
    }
  }

  async skipStep(stepId: string, context: ExecutionContext): Promise<StepExecutionResult> {
    const step = await this.stepRepository.findOne({
      where: { id: stepId },
      relations: ['instance']
    });

    if (!step) {
      throw new NotFoundException(`Step ${stepId} not found`);
    }

    if (!step.canBeSkipped) {
      throw new BadRequestException(`Step ${stepId} cannot be skipped in current state: ${step.executionState}`);
    }

    step.skipExecution();
    await this.stepRepository.save(step);

    // Update instance progress
    await this.updateInstanceProgress(step.instanceId);

    await this.auditService.createSystemLog(
      'step_skipped',
      `Skipped step '${step.name}' in instance '${step.instance.name}'`,
      context.userId,
      context.userName,
      { 
        instanceId: step.instanceId, 
        stepId: step.id, 
        stepName: step.name 
      }
    );

    return {
      success: true,
      stepId: step.id,
      stepName: step.name,
      executionState: step.executionState,
      duration: 0,
      message: 'Step skipped successfully'
    };
  }

  async retryStep(stepId: string, context: ExecutionContext): Promise<StepExecutionResult> {
    const step = await this.stepRepository.findOne({
      where: { id: stepId },
      relations: ['instance']
    });

    if (!step) {
      throw new NotFoundException(`Step ${stepId} not found`);
    }

    if (!step.canBeRetried) {
      throw new BadRequestException(`Step ${stepId} cannot be retried. Retry count: ${step.retryCount}/${step.maxRetries}`);
    }

    step.retryExecution();
    await this.stepRepository.save(step);

    // Re-execute the step
    return this.executeStep(step, context);
  }

  async getExecutionStatus(instanceId: string): Promise<ExecutionResult> {
    const instance = await this.getInstanceWithSteps(instanceId);
    return this.createExecutionResult(instance, 'Execution status retrieved');
  }

  async getStepExecutionStatus(stepId: string): Promise<StepExecutionResult> {
    const step = await this.stepRepository.findOne({
      where: { id: stepId },
      relations: ['instance']
    });

    if (!step) {
      throw new NotFoundException(`Step ${stepId} not found`);
    }

    return {
      success: step.isCompleted,
      stepId: step.id,
      stepName: step.name,
      executionState: step.executionState,
      duration: step.duration,
      outputData: step.outputData,
      error: step.stepError,
      message: `Step status: ${step.executionState}`
    };
  }

  private async getInstanceWithSteps(instanceId: string): Promise<WorkflowInstance> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(instanceId)) {
      throw new NotFoundException(`Invalid instance ID format: ${instanceId}. Expected UUID format.`);
    }

    const instance = await this.instanceRepository.findOne({
      where: { id: instanceId },
      relations: ['steps', 'template']
    });

    if (!instance) {
      throw new NotFoundException(`Instance ${instanceId} not found`);
    }

    return instance;
  }

  private async simulateStepExecution(step: InstanceStep, context: ExecutionContext): Promise<void> {
    // Simulate webhook call or API execution
    if (step.triggerUrl) {
      // In real implementation, this would make an HTTP request
      await new Promise(resolve => setTimeout(resolve, Math.random() * 2000 + 500)); // 0.5-2.5 seconds
      
      // Simulate occasional failures
      if (Math.random() < 0.1) { // 10% failure rate
        throw new Error(`Simulated webhook failure for step ${step.name}`);
      }
    } else {
      // Simulate manual step execution
      await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 200)); // 0.2-1.2 seconds
    }
  }

  private async updateInstanceProgress(instanceId: string): Promise<void> {
    const instance = await this.getInstanceWithSteps(instanceId);
    
    const completedSteps = instance.steps.filter(s => s.isCompleted).length;
    const failedSteps = instance.steps.filter(s => s.isFailed).length;
    const totalSteps = instance.steps.length;

    // Update execution stats
    instance.executionStats = {
      totalSteps,
      completedSteps,
      failedSteps,
      skippedSteps: instance.steps.filter(s => s.isSkipped).length,
      startedAt: instance.executionStartTime,
      completedAt: instance.executionEndTime,
      duration: instance.duration
    };

    // Check if instance is complete
    if (completedSteps + failedSteps === totalSteps) {
      if (failedSteps === 0) {
        instance.completeExecution();
      } else {
        const executionError: ExecutionError = {
          code: 'INSTANCE_FAILED',
          message: `${failedSteps} steps failed out of ${totalSteps} total steps`,
          timestamp: new Date(),
          retryCount: instance.retryCount,
          maxRetries: instance.maxRetries,
          context: { instanceId, failedSteps, totalSteps }
        };
        instance.failExecution(executionError);
      }
    }

    await this.instanceRepository.save(instance);
  }

  private createExecutionResult(instance: WorkflowInstance, message: string, error?: ExecutionError): ExecutionResult {
    const completedSteps = instance.steps.filter(s => s.isCompleted).length;
    const failedSteps = instance.steps.filter(s => s.isFailed).length;

    return {
      success: instance.isCompleted,
      instanceId: instance.id,
      currentStepIndex: instance.currentStepIndex,
      totalSteps: instance.steps.length,
      completedSteps,
      failedSteps,
      executionState: instance.executionState,
      error,
      metrics: instance.executionMetrics,
      message
    };
  }
} 