import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkflowInstance, InstanceStatus } from '../entities/workflow-instance.entity';
import { InstanceStep } from '../entities/instance-step.entity';
import { PolicyTemplate } from '../entities/template.entity';
import { AuditLog } from '../entities/audit-log.entity';
import { 
  CreateInstanceDto, 
  UpdateInstanceDto, 
  TriggerInstanceDto,
  InstanceResponseDto, 
  InstanceListResponseDto,
  InstanceActionResponseDto 
} from '../dto/instance.dto';

@Injectable()
export class InstanceService {
  constructor(
    @InjectRepository(WorkflowInstance)
    private instanceRepository: Repository<WorkflowInstance>,
    @InjectRepository(InstanceStep)
    private stepRepository: Repository<InstanceStep>,
    @InjectRepository(PolicyTemplate)
    private templateRepository: Repository<PolicyTemplate>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async createInstance(createDto: CreateInstanceDto, userId: string, userName: string): Promise<InstanceResponseDto> {
    // Validate template exists and is active
    const template = await this.templateRepository.findOne({
      where: { id: createDto.templateId, isActive: true }
    });

    if (!template) {
      throw new NotFoundException(`Template with ID '${createDto.templateId}' not found or inactive`);
    }

    if (!template.isValid) {
      throw new BadRequestException(`Template '${template.name}' is not valid and cannot be used to create instances`);
    }

    // Create workflow instance
    const instance = this.instanceRepository.create({
      name: createDto.name,
      status: 'pending',
      templateId: createDto.templateId,
      context: createDto.context,
      variables: createDto.variables || {},
      createdBy: userId,
      assignedTo: createDto.assignedTo,
      executionStats: {
        totalSteps: template.stepsCount,
        completedSteps: 0,
        failedSteps: 0,
        skippedSteps: 0
      }
    });

    const savedInstance = await this.instanceRepository.save(instance);

    // Create instance steps from template steps
    const instanceSteps = template.steps.map((templateStep, index) => 
      this.stepRepository.create({
        name: templateStep.name,
        description: templateStep.description,
        status: 'pending',
        order: index,
        role: templateStep.role,
        triggerUrl: templateStep.triggerUrl,
        instanceId: savedInstance.id,
        templateStepId: templateStep.id,
        execution: {
          attempts: 0,
          maxAttempts: 3
        }
      })
    );

    await this.stepRepository.save(instanceSteps);

    // Log the creation
    await this.logAudit('instance_created', savedInstance.id, savedInstance.name, 
      template.id, userId, userName, `Created workflow instance '${savedInstance.name}' from template '${template.name}'`);

    return this.mapToResponseDto(savedInstance);
  }

  async updateInstance(id: string, updateDto: UpdateInstanceDto, userId: string, userName: string): Promise<InstanceResponseDto> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException(`Invalid instance ID format: ${id}. Expected UUID format.`);
    }

    const instance = await this.instanceRepository.findOne({
      where: { id },
      relations: ['template', 'steps']
    });

    if (!instance) {
      throw new NotFoundException(`Instance with ID '${id}' not found`);
    }

    const oldStatus = instance.status;
    Object.assign(instance, updateDto);

    // Handle status transitions
    if (updateDto.status && updateDto.status !== oldStatus) {
      await this.handleStatusTransition(instance, oldStatus, updateDto.status);
    }

    const savedInstance = await this.instanceRepository.save(instance);

    // Log the update
    await this.logAudit('instance_updated', id, instance.name, instance.templateId, 
      userId, userName, `Updated workflow instance '${instance.name}'`, {
        oldStatus,
        newStatus: updateDto.status
      });

    return this.mapToResponseDto(savedInstance);
  }

  async getInstance(id: string): Promise<InstanceResponseDto> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException(`Invalid instance ID format: ${id}. Expected UUID format.`);
    }

    const instance = await this.instanceRepository.findOne({
      where: { id },
      relations: ['template', 'steps']
    });

    if (!instance) {
      throw new NotFoundException(`Instance with ID '${id}' not found`);
    }

    return this.mapToResponseDto(instance);
  }

  async listInstances(
    page: number = 1,
    limit: number = 20,
    status?: InstanceStatus,
    templateId?: string,
    assignedTo?: string
  ): Promise<InstanceListResponseDto> {
    const offset = (page - 1) * limit;

    const queryBuilder = this.instanceRepository.createQueryBuilder('instance')
      .leftJoinAndSelect('instance.template', 'template')
      .leftJoinAndSelect('instance.steps', 'steps')
      .orderBy('instance.createdAt', 'DESC');

    if (status) {
      queryBuilder.andWhere('instance.status = :status', { status });
    }

    if (templateId) {
      queryBuilder.andWhere('instance.templateId = :templateId', { templateId });
    }

    if (assignedTo) {
      queryBuilder.andWhere('instance.assignedTo = :assignedTo', { assignedTo });
    }

    const [instances, total] = await queryBuilder
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return {
      instances: instances.map(instance => this.mapToResponseDto(instance)),
      total,
      page,
      limit
    };
  }

  async startInstance(id: string, userId: string, userName: string): Promise<InstanceActionResponseDto> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException(`Invalid instance ID format: ${id}. Expected UUID format.`);
    }

    const instance = await this.instanceRepository.findOne({
      where: { id },
      relations: ['template', 'steps']
    });

    if (!instance) {
      throw new NotFoundException(`Instance with ID '${id}' not found`);
    }

    if (instance.status !== 'pending') {
      throw new BadRequestException(`Instance must be in 'pending' status to start. Current status: ${instance.status}`);
    }

    instance.status = 'running';
    instance.startedAt = new Date();
    
    // Update execution stats
    instance.executionStats = {
      ...instance.executionStats,
      startedAt: new Date()
    };

    const savedInstance = await this.instanceRepository.save(instance);

    // Log the start
    await this.logAudit('instance_started', id, instance.name, instance.templateId, 
      userId, userName, `Started workflow instance '${instance.name}'`);

    return {
      success: true,
      message: `Workflow instance '${instance.name}' started successfully`,
      instance: this.mapToResponseDto(savedInstance)
    };
  }

  async pauseInstance(id: string, userId: string, userName: string): Promise<InstanceActionResponseDto> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException(`Invalid instance ID format: ${id}. Expected UUID format.`);
    }

    const instance = await this.instanceRepository.findOne({
      where: { id },
      relations: ['template', 'steps']
    });

    if (!instance) {
      throw new NotFoundException(`Instance with ID '${id}' not found`);
    }

    if (instance.status !== 'running') {
      throw new BadRequestException(`Only running instances can be paused. Current status: ${instance.status}`);
    }

    instance.status = 'paused';
    const savedInstance = await this.instanceRepository.save(instance);

    await this.logAudit('instance_paused', id, instance.name, instance.templateId, 
      userId, userName, `Paused workflow instance '${instance.name}'`);

    return {
      success: true,
      message: `Workflow instance '${instance.name}' paused successfully`,
      instance: this.mapToResponseDto(savedInstance)
    };
  }

  async cancelInstance(id: string, userId: string, userName: string): Promise<InstanceActionResponseDto> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException(`Invalid instance ID format: ${id}. Expected UUID format.`);
    }

    const instance = await this.instanceRepository.findOne({
      where: { id },
      relations: ['template', 'steps']
    });

    if (!instance) {
      throw new NotFoundException(`Instance with ID '${id}' not found`);
    }

    if (!instance.canBeCancelled) {
      throw new BadRequestException(`Instance cannot be cancelled in '${instance.status}' status`);
    }

    instance.status = 'cancelled';
    instance.completedAt = new Date();
    const savedInstance = await this.instanceRepository.save(instance);

    await this.logAudit('instance_cancelled', id, instance.name, instance.templateId, 
      userId, userName, `Cancelled workflow instance '${instance.name}'`);

    return {
      success: true,
      message: `Workflow instance '${instance.name}' cancelled successfully`,
      instance: this.mapToResponseDto(savedInstance)
    };
  }

  async triggerStep(instanceId: string, stepId: string, triggerDto: TriggerInstanceDto, userId: string, userName: string): Promise<InstanceActionResponseDto> {
    // Validate UUID format for instanceId
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(instanceId)) {
      throw new NotFoundException(`Invalid instance ID format: ${instanceId}. Expected UUID format.`);
    }

    // Validate UUID format for stepId
    if (!uuidRegex.test(stepId)) {
      throw new NotFoundException(`Invalid step ID format: ${stepId}. Expected UUID format.`);
    }

    const step = await this.stepRepository.findOne({
      where: { id: stepId, instanceId },
      relations: ['instance']
    });

    if (!step) {
      throw new NotFoundException(`Step with ID '${stepId}' not found in instance '${instanceId}'`);
    }

    if (step.status !== 'pending') {
      throw new BadRequestException(`Step must be in 'pending' status to trigger. Current status: ${step.status}`);
    }

    // Update step status and execution info
    step.status = 'running';
    step.startedAt = new Date();
    step.inputData = triggerDto.inputData || {};
    step.notes = triggerDto.notes || '';
    
    step.execution = {
      ...step.execution,
      attempts: (step.execution?.attempts || 0) + 1,
      startedAt: new Date()
    };

    step.assignment = {
      assignedTo: userId,
      assignedBy: userId,
      assignedAt: new Date(),
      role: step.role,
      notificationSent: false
    };

    await this.stepRepository.save(step);

    // Log the step trigger
    await this.logAudit('step_started', step.id, step.name, instanceId, 
      userId, userName, `Triggered step '${step.name}' in instance '${step.instance.name}'`);

    return {
      success: true,
      message: `Step '${step.name}' triggered successfully`,
      instance: await this.getInstance(instanceId)
    };
  }

  async completeStep(instanceId: string, stepId: string, outputData: any, userId: string, userName: string): Promise<InstanceActionResponseDto> {
    // Validate UUID format for instanceId
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(instanceId)) {
      throw new NotFoundException(`Invalid instance ID format: ${instanceId}. Expected UUID format.`);
    }

    // Validate UUID format for stepId
    if (!uuidRegex.test(stepId)) {
      throw new NotFoundException(`Invalid step ID format: ${stepId}. Expected UUID format.`);
    }

    const step = await this.stepRepository.findOne({
      where: { id: stepId, instanceId },
      relations: ['instance']
    });

    if (!step) {
      throw new NotFoundException(`Step with ID '${stepId}' not found in instance '${instanceId}'`);
    }

    if (step.status !== 'running') {
      throw new BadRequestException(`Step must be in 'running' status to complete. Current status: ${step.status}`);
    }

    // Update step status
    step.status = 'completed';
    step.completedAt = new Date();
    step.outputData = outputData || {};
    
    step.execution = {
      ...step.execution,
      completedAt: new Date(),
      duration: step.startedAt ? new Date().getTime() - step.startedAt.getTime() : 0
    };

    await this.stepRepository.save(step);

    // Update instance progress
    await this.updateInstanceProgress(instanceId);

    // Log step completion
    await this.logAudit('step_completed', step.id, step.name, instanceId, 
      userId, userName, `Completed step '${step.name}' in instance '${step.instance.name}'`);

    return {
      success: true,
      message: `Step '${step.name}' completed successfully`,
      instance: await this.getInstance(instanceId)
    };
  }

  private async updateInstanceProgress(instanceId: string): Promise<void> {
    const instance = await this.instanceRepository.findOne({
      where: { id: instanceId },
      relations: ['steps']
    });

    if (!instance) return;

    const totalSteps = instance.steps.length;
    const completedSteps = instance.steps.filter(s => s.status === 'completed').length;
    const failedSteps = instance.steps.filter(s => s.status === 'failed').length;
    const skippedSteps = instance.steps.filter(s => s.status === 'skipped').length;

    instance.executionStats = {
      totalSteps,
      completedSteps,
      failedSteps,
      skippedSteps,
      startedAt: instance.executionStats?.startedAt,
      completedAt: completedSteps === totalSteps ? new Date() : undefined,
      duration: instance.startedAt ? new Date().getTime() - instance.startedAt.getTime() : 0
    };

    // Update instance status if all steps are complete
    if (completedSteps === totalSteps) {
      instance.status = 'completed';
      instance.completedAt = new Date();
    } else if (failedSteps > 0 && (completedSteps + failedSteps + skippedSteps) === totalSteps) {
      instance.status = 'failed';
      instance.completedAt = new Date();
    }

    await this.instanceRepository.save(instance);
  }

  private async handleStatusTransition(instance: WorkflowInstance, oldStatus: InstanceStatus, newStatus: InstanceStatus): Promise<void> {
    switch (newStatus) {
      case 'running':
        if (!instance.startedAt) {
          instance.startedAt = new Date();
        }
        break;
      case 'completed':
      case 'failed':
      case 'cancelled':
        if (!instance.completedAt) {
          instance.completedAt = new Date();
        }
        break;
    }
  }

  private mapToResponseDto(instance: WorkflowInstance): InstanceResponseDto {
    return {
      id: instance.id,
      name: instance.name,
      status: instance.status,
      context: instance.context,
      executionStats: instance.executionStats,
      errorMessage: instance.errorMessage,
      variables: instance.variables,
      template: {
        id: instance.template.id,
        name: instance.template.name,
        deviceType: instance.template.deviceType,
        stepsCount: instance.template.stepsCount
      },
      createdBy: instance.createdBy,
      assignedTo: instance.assignedTo,
      createdAt: instance.createdAt,
      updatedAt: instance.updatedAt,
      startedAt: instance.startedAt,
      completedAt: instance.completedAt,
      steps: instance.steps?.map(step => ({
        id: step.id,
        name: step.name,
        description: step.description,
        status: step.status,
        order: step.order,
        role: step.role,
        triggerUrl: step.triggerUrl,
        execution: step.execution,
        assignment: step.assignment,
        inputData: step.inputData,
        outputData: step.outputData,
        notes: step.notes,
        createdAt: step.createdAt,
        updatedAt: step.updatedAt,
        startedAt: step.startedAt,
        completedAt: step.completedAt,
        isCompleted: step.isCompleted,
        isFailed: step.isFailed,
        isRunning: step.isRunning,
        canBeRetried: step.canBeRetried,
        duration: step.duration
      })) || [],
      progressPercentage: instance.progressPercentage,
      isRunning: instance.isRunning,
      isCompleted: instance.isCompleted,
      isFailed: instance.isFailed,
      canBeCancelled: instance.canBeCancelled,
      duration: instance.duration
    };
  }

  private async logAudit(
    action: any,
    instanceId: string,
    instanceName: string,
    templateId: string,
    userId: string,
    userName: string,
    description: string,
    details?: any
  ): Promise<void> {
    const auditLog = this.auditLogRepository.create({
      action,
      description,
      context: {
        instanceId,
        instanceName,
        templateId,
        userId
      },
      details,
      userId,
      userName,
      severity: 'info'
    });

    await this.auditLogRepository.save(auditLog);
  }

  // Phase 2 Enhanced Methods

  async getMonitoringDashboard(): Promise<any> {
    const [
      totalInstances,
      runningInstances,
      completedInstances,
      failedInstances,
      pendingInstances
    ] = await Promise.all([
      this.instanceRepository.count(),
      this.instanceRepository.count({ where: { status: 'running' } }),
      this.instanceRepository.count({ where: { status: 'completed' } }),
      this.instanceRepository.count({ where: { status: 'failed' } }),
      this.instanceRepository.count({ where: { status: 'pending' } })
    ]);

    const recentInstances = await this.instanceRepository.find({
      where: {},
      order: { createdAt: 'DESC' },
      take: 10,
      relations: ['template']
    });

    return {
      summary: {
        total: totalInstances,
        running: runningInstances,
        completed: completedInstances,
        failed: failedInstances,
        pending: pendingInstances,
        successRate: totalInstances > 0 ? Math.round((completedInstances / totalInstances) * 100) : 0
      },
      recentInstances: recentInstances.map(instance => ({
        id: instance.id,
        name: instance.name,
        status: instance.status,
        templateName: instance.template?.name,
        createdAt: instance.createdAt,
        progress: instance.progressPercentage
      }))
    };
  }

  async getPerformanceMetrics(): Promise<any> {
    const instances = await this.instanceRepository.find({
      where: { status: 'completed' },
      select: ['startedAt', 'completedAt', 'executionStats']
    });

    const metrics = {
      averageExecutionTime: 0,
      totalExecutions: instances.length,
      successRate: 0,
      stepPerformance: {}
    };

    if (instances.length > 0) {
      const executionTimes = instances.map(instance => {
        if (instance.startedAt && instance.completedAt) {
          return instance.completedAt.getTime() - instance.startedAt.getTime();
        }
        return 0;
      }).filter(time => time > 0);

      metrics.averageExecutionTime = executionTimes.length > 0 
        ? Math.round(executionTimes.reduce((sum, time) => sum + time, 0) / executionTimes.length)
        : 0;

      const successfulInstances = instances.filter(instance => 
        instance.executionStats?.completedSteps === instance.executionStats?.totalSteps
      );
      metrics.successRate = Math.round((successfulInstances.length / instances.length) * 100);
    }

    return metrics;
  }

  async assignStep(
    instanceId: string, 
    stepId: string, 
    assignedTo: string, 
    role: string, 
    userId: string, 
    userName: string
  ): Promise<InstanceActionResponseDto> {
    // Validate UUID format for instanceId
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(instanceId)) {
      throw new NotFoundException(`Invalid instance ID format: ${instanceId}. Expected UUID format.`);
    }

    // Validate UUID format for stepId
    if (!uuidRegex.test(stepId)) {
      throw new NotFoundException(`Invalid step ID format: ${stepId}. Expected UUID format.`);
    }

    const instance = await this.instanceRepository.findOne({
      where: { id: instanceId },
      relations: ['steps', 'template']
    });

    if (!instance) {
      throw new NotFoundException(`Instance with ID '${instanceId}' not found`);
    }

    const step = instance.steps.find(s => s.id === stepId);
    if (!step) {
      throw new NotFoundException(`Step with ID '${stepId}' not found in instance '${instanceId}'`);
    }

    if (step.status !== 'pending') {
      throw new BadRequestException(`Step '${step.name}' cannot be assigned in current status '${step.status}'`);
    }

    step.assignment = {
      assignedTo,
      assignedBy: userId,
      assignedAt: new Date(),
      role,
      notificationSent: false
    };

    await this.stepRepository.save(step);

    await this.logAudit(
      'step_assigned',
      instanceId,
      instance.name,
      instance.templateId,
      userId,
      userName,
      `Step '${step.name}' assigned to user '${assignedTo}' with role '${role}'`
    );

    return {
      success: true,
      message: `Step '${step.name}' assigned to user '${assignedTo}'`,
      instance: this.mapToResponseDto(instance)
    };
  }

  async deleteInstance(id: string, userId: string, userName: string): Promise<{ message: string }> {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException(`Invalid instance ID format: ${id}. Expected UUID format.`);
    }

    const instance = await this.instanceRepository.findOne({
      where: { id },
      relations: ['template']
    });

    if (!instance) {
      throw new NotFoundException(`Instance with ID '${id}' not found`);
    }

    if (instance.status === 'running') {
      throw new BadRequestException(`Cannot delete running instance '${instance.name}'. Please cancel it first.`);
    }

    // Delete associated steps first
    await this.stepRepository.delete({ instanceId: id });

    // Delete the instance
    await this.instanceRepository.delete(id);

    await this.logAudit(
      'instance_deleted',
      id,
      instance.name,
      instance.templateId,
      userId,
      userName,
      `Deleted workflow instance '${instance.name}'`
    );

    return {
      message: `Instance '${instance.name}' deleted successfully`
    };
  }
}