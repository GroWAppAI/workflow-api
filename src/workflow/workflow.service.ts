import { Injectable, NotFoundException, BadRequestException, Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { N8nService } from './n8n.service';
import { ErrorHandler, ErrorContext } from './utils/error-handler.util';
import { AuthContextService } from '../auth/auth-context.service';
import { StructuredLogger, LogContext } from '../common/logging/logger.service';
import { WorkflowTemplate } from './entities/workflow-template.entity';
import { WorkflowMapping } from './entities/workflow-mapping.entity';
import { generateN8nWorkflow } from './templates/base-template';
import { approvalWorkflowTemplate } from './templates/approval-workflow';
import {
  CreateWorkflowRequest,
  ActivateWorkflowRequest,
  RunWorkflowRequest,
  ApprovalRequest,
  ApprovalDecisionRequest,
  ExecutionCallback,
  DeployRequest,
  DiffWorkflowRequest,
  UpgradeWorkflowRequest,
} from './dto/requests.dto';
import {
  PreviewWorkflowResponse,
  CreateWorkflowResponse,
  N8nExecutionStopResponse,
  EmbedUrlResponse,
  ApprovalRequestResponse,
  ApprovalDecisionResponse,
  CallbackAck,
  DeployAcceptedResponse,
  DiffWorkflowResponse,
  UpgradeWorkflowResponse,
} from './dto/responses.dto';
import {
  N8nHealth,
  N8nWorkflow,
  N8nExecution,
  ProjectWorkflowMap,
  WorkflowApproval,
} from './dto/base.dto';
import { TestCredentialsDto, CredentialTestResponse } from './dto/credentials.dto';

@Injectable()
export class WorkflowService {
  private readonly logger: StructuredLogger;

  constructor(
    private configService: ConfigService,
    private readonly n8nService: N8nService,
    private readonly authContext: AuthContextService,
    private readonly structuredLogger: StructuredLogger,
    @InjectRepository(WorkflowTemplate)
    private workflowTemplateRepository: Repository<WorkflowTemplate>,
    @InjectRepository(WorkflowMapping)
    private workflowMappingRepository: Repository<WorkflowMapping>,
  ) {
    this.logger = structuredLogger;
    this.logger.setContext('WorkflowService');
    // TODO: Only generate hard-coded template for demo/testing
  }

  async getHealth(): Promise<N8nHealth> {
    return this.n8nService.getHealth();
  }

  async previewWorkflow(request: CreateWorkflowRequest): Promise<PreviewWorkflowResponse> {
    const template = await this.getTemplateForProject(request.projectType, request.category);
    const n8nWorkflow = await this.generateWorkflowFromTemplate(request, template);

    return {
      template: template.toDTO(),
      appliedStages: template.templateDef.stages,
      n8nPayload: n8nWorkflow,
    };
  }

  async createWorkflow(request: CreateWorkflowRequest): Promise<CreateWorkflowResponse> {
    // Get template
    const template = await this.getTemplateForProject(request.projectType, request.category);
    
    // Generate n8n workflow
    const n8nWorkflow = await this.generateWorkflowFromTemplate(request, template);
    
    // Create workflow in n8n
    const createdWorkflow = await this.n8nService.createWorkflow(n8nWorkflow);

    // Create mapping entity and save it
    const mappingEntity = this.workflowMappingRepository.create({
      projectId: request.projectId,
      category: request.category,
      templateId: template.id,
      templateVersion: template.version,
      n8nWorkflowId: createdWorkflow.id,
      version: 1,
      status: 'active',
      createdBy: this.authContext.getCurrentUserId(),
      metadata: request.metadata,
    });

    const savedMapping = await this.workflowMappingRepository.save(mappingEntity);

    // Convert to DTO manually to avoid method binding issues
    const mappingDTO = {
      id: savedMapping.id,
      projectId: savedMapping.projectId,
      category: savedMapping.category,
      templateId: savedMapping.templateId,
      templateVersion: savedMapping.templateVersion,
      n8nWorkflowId: savedMapping.n8nWorkflowId,
      version: savedMapping.version,
      status: savedMapping.status,
      createdBy: savedMapping.createdBy,
      createdAt: savedMapping.createdAt.toISOString(),
      lastExecutionId: savedMapping.lastExecutionId,
      lastExecutionAt: savedMapping.lastExecutionAt?.toISOString(),
      metadata: savedMapping.metadata,
      updatedAt: savedMapping.updatedAt.toISOString(),
    };

    // Return DTO matching CreateWorkflowResponse structure
    return {
      n8nWorkflowId: createdWorkflow.id,
      mapping: mappingDTO,
      appliedStages: template.templateDef.stages,
    };
  }

  async createN8nWorkflow(workflowData: any): Promise<N8nWorkflow> {
    // Create workflow directly on n8n with the provided structure
    return this.n8nService.createWorkflow(workflowData);
  }

  async activateWorkflow(request: ActivateWorkflowRequest): Promise<N8nWorkflow> {
    return this.n8nService.activateWorkflow(request.workflowId, request.active);
  }

  async archiveWorkflow(mapId: string): Promise<ProjectWorkflowMap> {
    const context: ErrorContext = {
      service: 'WorkflowService',
      method: 'archiveWorkflow',
      params: { mapId }
    };

    return ErrorHandler.withErrorHandling(async () => {
      // Validate input
      ErrorHandler.validateRequired({ mapId }, ['mapId']);

      // Find mapping
      const mapping = await this.workflowMappingRepository.findOne({
        where: { id: mapId },
      });

      ErrorHandler.validateEntityExists(mapping, 'Workflow mapping', mapId);

      // TypeScript assertion: mapping is guaranteed to exist after validateEntityExists
      const validMapping = mapping!;

      if (!validMapping.n8nWorkflowId) {
        throw new BadRequestException(
          `Workflow mapping ${mapId} has no associated n8n workflow ID. Cannot archive.`
        );
      }

      // Deactivate in n8n
      await this.n8nService.activateWorkflow(validMapping.n8nWorkflowId, false);
      
      // Update mapping status
      validMapping.status = 'archived';
      const updated = await this.workflowMappingRepository.save(validMapping);
      
      // Convert to DTO manually to avoid method binding issues
      return {
        id: updated.id,
        projectId: updated.projectId,
        category: updated.category,
        templateId: updated.templateId,
        templateVersion: updated.templateVersion,
        n8nWorkflowId: updated.n8nWorkflowId,
        version: updated.version,
        status: updated.status,
        createdBy: updated.createdBy,
        createdAt: updated.createdAt.toISOString(),
        lastExecutionId: updated.lastExecutionId,
        lastExecutionAt: updated.lastExecutionAt?.toISOString(),
        metadata: updated.metadata,
        updatedAt: updated.updatedAt.toISOString(),
      };
    }, context, `Failed to archive workflow mapping ${mapId}`);
  }

  async runWorkflow(request: RunWorkflowRequest): Promise<N8nExecution> {
    let workflowId: string | number;
    
    if (this.isUUID(request.workflowInstanceId)) {
      // Handle UUID-based workflow mapping
      const mapping = await this.workflowMappingRepository.findOne({
        where: { id: request.workflowInstanceId },
      });
      
      if (!mapping) {
        throw new NotFoundException(`Workflow mapping ${request.workflowInstanceId} not found`);
      }

      if (!mapping.n8nWorkflowId) {
        throw new NotFoundException(`Workflow mapping ${request.workflowInstanceId} has no associated n8n workflow ID`);
      }

      workflowId = mapping.n8nWorkflowId!;
    } else {
      // Handle direct n8n workflow ID (can be string or number)
      const parsedId = parseInt(request.workflowInstanceId, 10);
      if (!isNaN(parsedId)) {
        // If it's a valid number, use the number
        workflowId = parsedId;
      } else {
        // If it's not a number, treat it as a string ID (modern n8n uses string IDs)
        workflowId = request.workflowInstanceId;
      }
    }

    try {
      // First, verify the workflow exists and get its details
      const workflow = await this.n8nService.getWorkflow(workflowId);
      
      // Check if workflow is active
      if (!workflow.active) {
        throw new BadRequestException(
          `Workflow "${workflow.name}" (${workflowId}) is inactive. ` +
          `Please activate the workflow in n8n before executing it.`
        );
      }

      // Check if workflow has a manual trigger (can be executed via API)
      const hasManualTrigger = workflow.nodes.some(node => 
        node.type === 'n8n-nodes-base.manualTrigger' ||
        node.type === 'n8n-nodes-base.start'
      );

      const hasWebhookTrigger = workflow.nodes.some(node => 
        node.type === 'n8n-nodes-base.webhook'
      );

      if (hasWebhookTrigger && !hasManualTrigger) {
        throw new BadRequestException(
          `Workflow "${workflow.name}" (${workflowId}) is webhook-triggered and cannot be executed via API. ` +
          `Use the webhook URL or add a Manual Trigger node to make it API-executable.`
        );
      }

      // Ensure inputs is always an object, even if undefined
      const inputs = request.inputs || {};
      
      // Execute the workflow
      const execution = await this.n8nService.executeWorkflow(workflowId, inputs);
      
      // Workflow executed successfully
      return execution;

    } catch (error: any) {
      // Enhanced error handling with specific guidance
      if (error.response?.status === 404) {
        throw new NotFoundException(
          `Workflow ${workflowId} not found in n8n. Please verify the workflow ID exists.`
        );
      }
      
      if (error.response?.status === 400) {
        const errorMessage = error.response?.data?.message || 'Bad request';
        throw new BadRequestException(
          `Cannot execute workflow ${workflowId}: ${errorMessage}. ` +
          `Check if the workflow is properly configured and has the required trigger nodes.`
        );
      }

      if (error.response?.status === 401 || error.response?.status === 403) {
        throw new BadRequestException(
          `Access denied for workflow ${workflowId}. Please check API key permissions.`
        );
      }

      // Error details logged internally

      // Re-throw the error if it's already a NestJS exception
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }

      // Generic error fallback
      throw new BadRequestException(
        `Failed to execute workflow ${workflowId}: ${error.message || 'Unknown error'}`
      );
    }
  }

  async cancelExecution(execId: string): Promise<N8nExecutionStopResponse> {
    await this.n8nService.stopExecution(execId);
    const execution = await this.n8nService.getExecution(execId);
    
    return {
      id: execution.id,
      status: execution.status,
      stopped: execution.finished,
    };
  }

  async getExecutionStatus(executionId: string): Promise<N8nExecution> {
    return this.n8nService.getExecution(executionId);
  }

  async listExecutions(mapId: string, limit: number = 50): Promise<N8nExecution[]> {
    const mapping = await this.workflowMappingRepository.findOne({
      where: { id: mapId },
    });

    if (!mapping) {
      throw new NotFoundException(`Workflow mapping ${mapId} not found`);
    }

    if (!mapping.n8nWorkflowId) {
      throw new NotFoundException(`Workflow mapping ${mapId} has no associated n8n workflow ID`);
    }

    return this.n8nService.getExecutions(mapping.n8nWorkflowId!, limit);
  }

  async listWorkflows(category?: string, projectId?: string): Promise<any[]> {
    try {
      // PRIMARY SOURCE: Get all workflows from n8n (the source of truth)
      const n8nWorkflows = await this.n8nService.listWorkflows();
      
      // Get ALL local mappings for context and sync
      const allMappingsQuery = this.workflowMappingRepository.createQueryBuilder('mapping');
      const allMappings = await allMappingsQuery.getMany();
      
      // SYNC: Log what we would sync (future enhancement)
      await this.logSyncStatus(n8nWorkflows, allMappings);
      
      // Combine n8n workflows with local mapping data
      const enrichedWorkflows = n8nWorkflows.map(workflow => {
        const mapping = allMappings.find(m => m.n8nWorkflowId === workflow.id);
        return {
          ...workflow,
          _localMapping: mapping ? {
            id: mapping.id,
            projectId: mapping.projectId,
            category: mapping.category,
            templateId: mapping.templateId,
            templateVersion: mapping.templateVersion,
            n8nWorkflowId: mapping.n8nWorkflowId,
            version: mapping.version,
            status: mapping.status,
            createdBy: mapping.createdBy,
            createdAt: mapping.createdAt.toISOString(),
            lastExecutionId: mapping.lastExecutionId || undefined,
            lastExecutionAt: mapping.lastExecutionAt?.toISOString(),
            metadata: mapping.metadata,
            updatedAt: mapping.updatedAt.toISOString(),
          } : null,
          _source: 'n8n_primary',
          _hasLocalMapping: !!mapping
        };
      });
      
      // Apply filters AFTER getting all workflows from n8n
      if (category || projectId) {
        return enrichedWorkflows.filter(workflow => {
          const mapping = workflow._localMapping;
          if (!mapping) return false;
          
          if (category && mapping.category !== category) return false;
          if (projectId && mapping.projectId !== projectId) return false;
          
          return true;
        });
      }

      return enrichedWorkflows;
      
    } catch (error) {
      // Fallback: If n8n API fails, use local mappings only
      // TODO: Log to proper structured logger: N8n service unavailable, using local fallback
      
      const query = this.workflowMappingRepository.createQueryBuilder('mapping');

      if (category) {
        query.andWhere('mapping.category = :category', { category });
      }

      if (projectId) {
        query.andWhere('mapping.projectId = :projectId', { projectId });
      }

      const mappings = await query.getMany();
      
      // Return local mappings with simulated n8n structure
      return mappings.map(mapping => ({
        id: mapping.n8nWorkflowId,
        name: `Workflow ${mapping.n8nWorkflowId}`,
        active: mapping.status === 'active',
        _localMapping: {
          id: mapping.id,
          projectId: mapping.projectId,
          category: mapping.category,
          templateId: mapping.templateId,
          templateVersion: mapping.templateVersion,
          n8nWorkflowId: mapping.n8nWorkflowId,
          version: mapping.version,
          status: mapping.status,
          createdBy: mapping.createdBy,
          createdAt: mapping.createdAt.toISOString(),
          lastExecutionId: mapping.lastExecutionId || undefined,
          lastExecutionAt: mapping.lastExecutionAt?.toISOString(),
          metadata: mapping.metadata,
          updatedAt: mapping.updatedAt.toISOString(),
        },
        _source: 'local_fallback',
        _hasLocalMapping: true,
      }));
    }
  }

  async listProjects(): Promise<any[]> {
    try {
      // Get unique projects from workflow mappings
      const projects = await this.workflowMappingRepository
        .createQueryBuilder('mapping')
        .select('DISTINCT mapping.projectId', 'projectId')
        .addSelect('MIN(mapping.createdAt)', 'createdAt')
        .addSelect('COUNT(mapping.id)', 'workflowCount')
        .groupBy('mapping.projectId')
        .orderBy('MIN(mapping.createdAt)', 'DESC')
        .getRawMany();

      return projects.map(project => ({
        projectId: project.projectId,
        createdAt: project.createdAt,
        workflowCount: parseInt(project.workflowCount),
        status: 'active'
      }));
    } catch (error: any) {
      this.logger.error('Failed to list projects', error);
      return [];
    }
  }

  async getProjectWorkflows(projectId: string): Promise<any[]> {
    try {
      const mappings = await this.workflowMappingRepository.find({
        where: { projectId },
        order: { createdAt: 'DESC' }
      });

      return mappings.map(mapping => ({
        id: mapping.id,
        projectId: mapping.projectId,
        category: mapping.category,
        templateId: mapping.templateId,
        templateVersion: mapping.templateVersion,
        n8nWorkflowId: mapping.n8nWorkflowId,
        version: mapping.version,
        status: mapping.status,
        createdBy: mapping.createdBy,
        createdAt: mapping.createdAt.toISOString(),
        lastExecutionId: mapping.lastExecutionId,
        lastExecutionAt: mapping.lastExecutionAt?.toISOString(),
        metadata: mapping.metadata,
        updatedAt: mapping.updatedAt.toISOString(),
      }));
    } catch (error: any) {
      this.logger.error(`Failed to get workflows for project ${projectId}`, error);
      return [];
    }
  }

  private async logSyncStatus(n8nWorkflows: any[], localMappings: any[]): Promise<void> {
    // Sync status tracking for monitoring (could be logged to proper logger in production)
    const n8nWorkflowIds = new Set(n8nWorkflows.map(w => w.id));
    const localWorkflowIds = new Set(localMappings.map(m => m.n8nWorkflowId));
    
    const newInN8n = n8nWorkflows.filter(w => !localWorkflowIds.has(w.id));
    const removedFromN8n = localMappings.filter(m => !n8nWorkflowIds.has(m.n8nWorkflowId));
    
    // TODO: Replace with proper structured logging
    // Current counts: n8n=${n8nWorkflows.length}, local=${localMappings.length}, new=${newInN8n.length}, removed=${removedFromN8n.length}
  }

  async analyzeWorkflow(workflowId: string): Promise<any> {
    try {
      const workflow = await this.n8nService.getWorkflow(workflowId);
      
      // Analyze trigger nodes
      const triggerNodes = workflow.nodes.filter(node => 
        node.type.includes('trigger') || 
        node.type === 'n8n-nodes-base.webhook' ||
        node.type === 'n8n-nodes-base.manualTrigger' ||
        node.type === 'n8n-nodes-base.start'
      );

      const hasManualTrigger = triggerNodes.some(node => 
        node.type === 'n8n-nodes-base.manualTrigger' ||
        node.type === 'n8n-nodes-base.start'
      );

      const hasWebhookTrigger = triggerNodes.some(node => 
        node.type === 'n8n-nodes-base.webhook'
      );

      const hasScheduleTrigger = triggerNodes.some(node => 
        node.type === 'n8n-nodes-base.cron' ||
        node.type === 'n8n-nodes-base.interval'
      );

      // Determine executability
      const canExecuteViaAPI = hasManualTrigger || (workflow.active && !hasWebhookTrigger);
      const recommendedAction = this.getExecutionRecommendation(workflow, {
        hasManualTrigger,
        hasWebhookTrigger,
        hasScheduleTrigger
      });

      return {
        id: workflow.id,
        name: workflow.name,
        active: workflow.active,
        canExecuteViaAPI,
        triggerAnalysis: {
          hasManualTrigger,
          hasWebhookTrigger,
          hasScheduleTrigger,
          triggerNodes: triggerNodes.map(node => ({
            name: node.name,
            type: node.type,
            id: node.id
          }))
        },
        recommendation: recommendedAction,
        executionGuidance: this.getExecutionGuidance(workflow, {
          hasManualTrigger,
          hasWebhookTrigger,
          hasScheduleTrigger
        })
      };
    } catch (error: any) {
      this.logger.error('Error analyzing workflow', { 
        method: 'analyzeWorkflow',
        workflowId: workflowId.toString(),
        userId: this.authContext.getCurrentUserId()
      }, error);
      throw new NotFoundException(`Cannot analyze workflow ${workflowId}: ${error.message}`);
    }
  }

  private getExecutionRecommendation(workflow: any, triggers: any): string {
    if (!workflow.active) {
      return "ACTIVATE_WORKFLOW";
    }
    
    if (triggers.hasWebhookTrigger && !triggers.hasManualTrigger) {
      return "ADD_MANUAL_TRIGGER";
    }
    
    if (triggers.hasManualTrigger) {
      return "READY_FOR_EXECUTION";
    }
    
    if (triggers.hasScheduleTrigger) {
      return "SCHEDULE_BASED_ONLY";
    }
    
    return "ADD_TRIGGER_NODE";
  }

  private getExecutionGuidance(workflow: any, triggers: any): string[] {
    const guidance: string[] = [];
    
    if (!workflow.active) {
      guidance.push("• Activate the workflow in n8n interface");
    }
    
    if (triggers.hasWebhookTrigger && !triggers.hasManualTrigger) {
      guidance.push("• Add a Manual Trigger node to enable API execution");
      guidance.push("• Or use the webhook URL for triggering");
    }
    
    if (!triggers.hasManualTrigger && !triggers.hasWebhookTrigger && !triggers.hasScheduleTrigger) {
      guidance.push("• Add a trigger node (Manual Trigger recommended for API execution)");
    }
    
    if (triggers.hasManualTrigger && workflow.active) {
      guidance.push("• Workflow is ready for API execution");
      guidance.push("• Use POST /api/workflow/run with workflowInstanceId: " + workflow.id);
    }
    
    return guidance;
  }

  async viewWorkflow(workflowId: string): Promise<N8nWorkflow> {
    try {
      this.logger.log('Viewing workflow', {
      method: 'viewWorkflow',
      workflowId: workflowId.toString(),
      userId: this.authContext.getCurrentUserId()
    });
      
      if (!workflowId || workflowId.trim() === '') {
        throw new Error(`Invalid workflow ID: ${workflowId}. Cannot be empty.`);
      }
      
      return await this.n8nService.getWorkflow(workflowId);
    } catch (error: any) {
      this.logger.error('Error viewing workflow', {
        method: 'viewWorkflow', 
        workflowId: workflowId.toString(),
        userId: this.authContext.getCurrentUserId()
      }, error);
      throw error;
    }
  }

  async getEmbedUrl(workflowId: string, mode: 'view' | 'edit' | 'exec' = 'view'): Promise<EmbedUrlResponse> {
    const baseUrl = this.configService.get<string>('N8N_URL');
    const jwtSecret = this.configService.get<string>('JWT_SECRET');
    const expirySeconds = this.configService.get<number>('EMBED_URL_EXPIRY_SECONDS') || 3600;
    
    // TODO: Generate signed URL with proper JWT token
    return {
      embedUrl: `${baseUrl}/workflow/${workflowId}?mode=${mode}`,
      expires: Math.floor(Date.now() / 1000) + expirySeconds,
    };
  }

  async registerApprovalRequest(request: ApprovalRequest): Promise<ApprovalRequestResponse> {
    const approval: WorkflowApproval = {
      id: crypto.randomUUID(),
      workflowMapId: request.mapId,
      stageId: request.stageId,
      approvalToken: crypto.randomUUID(),
      requiredRoles: request.requiredRoles,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    // TODO: Save approval to database

    // Generate webhook URL for n8n to call when approval is decided
    const webhookUrl = `${this.configService.get('API_BASE_URL')}/api/workflow/approval/decision`;

    return {
      approvalToken: approval.approvalToken,
      webhookUrl,
    };
  }

  async approvalDecision(request: ApprovalDecisionRequest): Promise<ApprovalDecisionResponse> {
    // TODO: Get approval from database by token
    // TODO: Update approval status
    // TODO: Call n8n webhook to resume workflow
    
    return {
      status: request.decision,
      decidedBy: 'system', // TODO: Get from auth context
      decidedAt: new Date().toISOString(),
    };
  }

  async listPendingApprovals(mapId: string): Promise<WorkflowApproval[]> {
    // TODO: Get pending approvals from database
    return [];
  }

  async executionCallback(callback: ExecutionCallback): Promise<CallbackAck> {
    // TODO: Update execution status in database
    return { ok: true };
  }

  async agentDeploy(request: DeployRequest): Promise<DeployAcceptedResponse> {
    // TODO: Implement agent deployment logic
    return {
      deploymentId: crypto.randomUUID(),
      accepted: true,
    };
  }

  async diffWorkflows(request: DiffWorkflowRequest): Promise<DiffWorkflowResponse> {
    // Get both workflows from n8n
    // TODO: Get n8n workflow IDs from mappings
    const [workflowA, workflowB] = await Promise.all([
      this.n8nService.getWorkflow(0), // placeholder
      this.n8nService.getWorkflow(0), // placeholder
    ]);

    // Compare workflows
    return {
      nameA: workflowA.name,
      nameB: workflowB.name,
      nodeCountA: workflowA.nodes.length,
      nodeCountB: workflowB.nodes.length,
      addedNodes: [], // TODO: Implement diff logic
      removedNodes: [],
      changedNodes: [],
    };
  }

  async upgradeWorkflow(request: UpgradeWorkflowRequest): Promise<UpgradeWorkflowResponse> {
    // TODO: Implement workflow upgrade logic
    throw new Error('Not implemented');
  }

  async rollbackWorkflow(mapId: string): Promise<ProjectWorkflowMap> {
    // TODO: Implement workflow rollback logic
    throw new Error('Not implemented');
  }

  private async getTemplateForProject(projectType: string, category: string): Promise<WorkflowTemplate> {
    const template = await this.workflowTemplateRepository.findOne({
      where: {
        projectType,
        category,
        active: true,
      },
      order: {
        version: 'DESC',
      },
    });

    if (!template) {
      // For now, use the approval workflow template as default
      const defaultTemplate = await this.workflowTemplateRepository.save({
        name: `${projectType}-${category}`,
        projectType,
        category,
        version: 1,
        active: true,
        templateDef: approvalWorkflowTemplate,
        createdBy: this.authContext.getCurrentUserId(),
      });
      return defaultTemplate;
    }

    return template;
  }

  private async generateWorkflowFromTemplate(request: CreateWorkflowRequest, template: WorkflowTemplate): Promise<any> {
    const context = {
      projectId: request.projectId,
      category: request.category,
      roles: request.roles,
      deviceTypes: request.deviceTypes,
      metadata: request.metadata,
    };

    return generateN8nWorkflow(template.templateDef, context);
  }

  private isUUID(str: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(str);
  }
} 