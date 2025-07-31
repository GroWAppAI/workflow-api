import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiSecurity } from '@nestjs/swagger';
import { GetAppSSOGuard } from '../auth/getapp-sso.guard';
import { WorkflowService } from './workflow.service';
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
import { Public } from '../auth/public.decorator';

@Controller('workflow')
@ApiTags('Workflow Management')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class WorkflowController {
  constructor(private workflowService: WorkflowService) {}

  @Public()
  @Get('health')
  @ApiTags('Health')
  @ApiOperation({ summary: 'Check connectivity with n8n.' })
  @ApiResponse({ status: 200, description: 'n8n health payload.', type: N8nHealth })
  async getHealth(): Promise<N8nHealth> {
    return this.workflowService.getHealth();
  }

  @Post('preview')
  @Public()
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Preview a workflow generated for a given project context (no create in n8n).' })
  @ApiResponse({ status: 200, description: 'Preview generated successfully.', type: PreviewWorkflowResponse })
  async previewWorkflow(@Body() request: CreateWorkflowRequest): Promise<PreviewWorkflowResponse> {
    return this.workflowService.previewWorkflow(request);
  }

  @Post('create')
  @Public()
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Create a new n8n workflow instance from template & record project mapping.' })
  @ApiResponse({ status: 201, description: 'Workflow created.', type: CreateWorkflowResponse })
  async createWorkflow(@Body() request: CreateWorkflowRequest): Promise<CreateWorkflowResponse> {
    return this.workflowService.createWorkflow(request);
  }

  @Post('create-n8n')
  @Public()
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Create a workflow directly on n8n instance with provided structure.' })
  @ApiResponse({ status: 201, description: 'n8n workflow created.', type: N8nWorkflow })
  async createN8nWorkflow(@Body() workflowData: any): Promise<N8nWorkflow> {
    return this.workflowService.createN8nWorkflow(workflowData);
  }

  @Post('activate')
  @Public()
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Activate or deactivate a workflow in n8n.' })
  @ApiResponse({ status: 200, description: 'Activation state updated.', type: N8nWorkflow })
  async activateWorkflow(@Body() request: ActivateWorkflowRequest): Promise<N8nWorkflow> {
    return this.workflowService.activateWorkflow(request);
  }

  @Post('archive/:mapId')
  @Public()
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Archive a project workflow mapping and deactivate the underlying n8n workflow.' })
  @ApiResponse({ status: 200, description: 'Archived mapping record.', type: ProjectWorkflowMap })
  async archiveWorkflow(@Param('mapId') mapId: string): Promise<ProjectWorkflowMap> {
    return this.workflowService.archiveWorkflow(mapId);
  }

  @Post('run')
  @Public()
  @ApiTags('Execution')
  @ApiOperation({ summary: 'Execute a workflow (by mapping UUID or direct n8n workflow ID).' })
  @ApiResponse({ status: 200, description: 'Execution started.', type: N8nExecution })
  async runWorkflow(@Body() request: RunWorkflowRequest): Promise<N8nExecution> {
    return this.workflowService.runWorkflow(request);
  }

  @Post('cancel/:execId')
  @Public()
  @ApiTags('Execution')
  @ApiOperation({ summary: 'Stop an in-progress execution.' })
  @ApiResponse({ status: 200, description: 'Execution cancelled.', type: N8nExecutionStopResponse })
  async cancelExecution(@Param('execId') execId: string): Promise<N8nExecutionStopResponse> {
    return this.workflowService.cancelExecution(execId);
  }

  @Get('status/:executionId')
  @Public()
  @ApiTags('Execution')
  @ApiOperation({ summary: 'Retrieve status for a specific execution.' })
  @ApiResponse({ status: 200, description: 'Execution status payload.', type: N8nExecution })
  async getExecutionStatus(@Param('executionId') executionId: string): Promise<N8nExecution> {
    return this.workflowService.getExecutionStatus(executionId);
  }

  @Get('executions/:mapId')
  @Public()
  @ApiTags('Execution')
  @ApiOperation({ summary: 'List recent executions for a project workflow mapping.' })
  @ApiResponse({ status: 200, description: 'Execution list.', type: [N8nExecution] })
  async listExecutions(
    @Param('mapId') mapId: string,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
  ): Promise<N8nExecution[]> {
    return this.workflowService.listExecutions(mapId, limit);
  }

  @Get('workflows')
  @Public()
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'List all workflows with optional filtering.' })
  @ApiResponse({ status: 200, description: 'List of workflows.' })
  async listWorkflows(
    @Query('category') category?: string,
    @Query('projectId') projectId?: string,
  ): Promise<any[]> {
    return this.workflowService.listWorkflows(category, projectId);
  }

  @Get('projects')
  @Public()
  @ApiTags('Projects')
  @ApiOperation({ summary: 'List all projects with workflows.' })
  @ApiResponse({ status: 200, description: 'List of projects.' })
  async listProjects(): Promise<any[]> {
    return this.workflowService.listProjects();
  }

  @Get('projects/:projectId/workflows')
  @Public()
  @ApiTags('Projects')
  @ApiOperation({ summary: 'Get workflows for a specific project.' })
  @ApiResponse({ status: 200, description: 'Project workflows.' })
  async getProjectWorkflows(@Param('projectId') projectId: string): Promise<any[]> {
    return this.workflowService.getProjectWorkflows(projectId);
  }

  @Get('analyze/:workflowId')
  @Public()
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Analyze workflow executability and provide execution guidance.' })
  @ApiResponse({ status: 200, description: 'Workflow analysis completed.' })
  async analyzeWorkflow(@Param('workflowId') workflowId: string): Promise<any> {
    return this.workflowService.analyzeWorkflow(workflowId);
  }

  @Get('view/:workflowId')
  @Public()
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Retrieve raw workflow definition from n8n.' })
  @ApiResponse({ status: 200, description: 'n8n workflow definition.', type: N8nWorkflow })
  async viewWorkflow(@Param('workflowId') workflowId: string): Promise<N8nWorkflow> {
    return this.workflowService.viewWorkflow(workflowId);
  }

  @Get('embed/:workflowId')
  @Public()
  @ApiTags('Embed')
  @ApiOperation({ summary: 'Generate signed embed URL for n8n editor/log view.' })
  @ApiResponse({ status: 200, description: 'Signed embed URL with expiry.', type: EmbedUrlResponse })
  async getEmbedUrl(
    @Param('workflowId') workflowId: string,
    @Query('mode') mode: 'view' | 'edit' | 'exec' = 'view',
  ): Promise<EmbedUrlResponse> {
    return this.workflowService.getEmbedUrl(workflowId, mode);
  }

  @Post('approval/request')
  @ApiTags('Approvals')
  @ApiOperation({ summary: 'n8n calls this to register an approval stage (pauses workflow until decision).' })
  @ApiResponse({ status: 200, description: 'Approval registered.', type: ApprovalRequestResponse })
  async registerApprovalRequest(@Body() request: ApprovalRequest): Promise<ApprovalRequestResponse> {
    return this.workflowService.registerApprovalRequest(request);
  }

  @Post('approval/decision')
  @ApiTags('Approvals')
  @ApiOperation({ summary: 'Record an approval (approved / rejected) and resume n8n workflow.' })
  @ApiResponse({ status: 200, description: 'Decision recorded.', type: ApprovalDecisionResponse })
  async approvalDecision(@Body() request: ApprovalDecisionRequest): Promise<ApprovalDecisionResponse> {
    return this.workflowService.approvalDecision(request);
  }

  @Get('approval/pending/:mapId')
  @ApiTags('Approvals')
  @ApiOperation({ summary: 'List pending approval stages for a mapped workflow.' })
  @ApiResponse({ status: 200, description: 'Pending approvals.', type: [WorkflowApproval] })
  async listPendingApprovals(@Param('mapId') mapId: string): Promise<WorkflowApproval[]> {
    return this.workflowService.listPendingApprovals(mapId);
  }

  @Post('execution-callback')
  @ApiTags('Callbacks')
  @ApiOperation({ summary: 'n8n execution callback hook (success/error/partial updates).' })
  @ApiResponse({ status: 200, description: 'Callback accepted.', type: CallbackAck })
  async executionCallback(@Body() callback: ExecutionCallback): Promise<CallbackAck> {
    return this.workflowService.executionCallback(callback);
  }

  @Post('agent/deploy')
  @ApiTags('Deployment')
  @ApiOperation({ summary: 'Trigger a device/agent deployment (n8n → GetApp).' })
  @ApiResponse({ status: 202, description: 'Deployment accepted.', type: DeployAcceptedResponse })
  async agentDeploy(@Body() request: DeployRequest): Promise<DeployAcceptedResponse> {
    return this.workflowService.agentDeploy(request);
  }

  @Post('diff')
  @ApiTags('Diff')
  @ApiOperation({ summary: 'Compute structural diff between two workflow mappings.' })
  @ApiResponse({ status: 200, description: 'Diff result.', type: DiffWorkflowResponse })
  async diffWorkflows(@Body() request: DiffWorkflowRequest): Promise<DiffWorkflowResponse> {
    return this.workflowService.diffWorkflows(request);
  }

  @Post('upgrade')
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Upgrade a project workflow to a newer template version.' })
  @ApiResponse({ status: 202, description: 'Upgrade accepted (may be async).', type: UpgradeWorkflowResponse })
  async upgradeWorkflow(@Body() request: UpgradeWorkflowRequest): Promise<UpgradeWorkflowResponse> {
    return this.workflowService.upgradeWorkflow(request);
  }

  @Post('rollback/:mapId')
  @ApiTags('Workflows')
  @ApiOperation({ summary: 'Retrieve or reactivate a previous workflow mapping version (rollback helper).' })
  @ApiResponse({ status: 200, description: 'Rollback candidate mapping.', type: ProjectWorkflowMap })
  async rollbackWorkflow(@Param('mapId') mapId: string): Promise<ProjectWorkflowMap> {
    return this.workflowService.rollbackWorkflow(mapId);
  }
} 