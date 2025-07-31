import { Controller, Post, Get, Param, Body, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { WorkflowExecutionEngine, ExecutionContext, ExecutionResult, StepExecutionResult } from '../services/workflow-execution-engine.service';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { Public } from '../../auth/public.decorator';
import { User } from '../../auth/user.decorator';
import { UserInfo } from '../../auth/user-info.interface';

@ApiTags('Workflow Execution Control')
@Controller('api/execution')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class ExecutionController {
  constructor(private readonly executionEngine: WorkflowExecutionEngine) {}

  @Post(':instanceId/start')
  @Public()
  @ApiOperation({ 
    summary: 'Start workflow execution',
    description: 'Initiates execution of a workflow instance, starting from the first step.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Execution started successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        instanceId: { type: 'string' },
        currentStepIndex: { type: 'number' },
        totalSteps: { type: 'number' },
        completedSteps: { type: 'number' },
        failedSteps: { type: 'number' },
        executionState: { type: 'string' },
        message: { type: 'string' }
      }
    }
  })
  async startExecution(
    @Param('instanceId') instanceId: string,
    @Body() body: { variables?: Record<string, any>; metadata?: Record<string, any> },
    @User() user: UserInfo
  ): Promise<ExecutionResult> {
    const context: ExecutionContext = {
      instanceId,
      userId: user.id,
      userName: user.name,
      variables: body.variables,
      metadata: body.metadata
    };

    return this.executionEngine.startExecution(instanceId, context);
  }

  @Post(':instanceId/pause')
  @Public()
  @ApiOperation({ 
    summary: 'Pause workflow execution',
    description: 'Pauses the execution of a workflow instance, allowing for manual intervention.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Execution paused successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        instanceId: { type: 'string' },
        executionState: { type: 'string' },
        message: { type: 'string' }
      }
    }
  })
  async pauseExecution(
    @Param('instanceId') instanceId: string,
    @User() user: UserInfo
  ): Promise<ExecutionResult> {
    const context: ExecutionContext = {
      instanceId,
      userId: user.id,
      userName: user.name
    };

    return this.executionEngine.pauseExecution(instanceId, context);
  }

  @Post(':instanceId/resume')
  @Public()
  @ApiOperation({ 
    summary: 'Resume workflow execution',
    description: 'Resumes the execution of a paused workflow instance.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Execution resumed successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        instanceId: { type: 'string' },
        executionState: { type: 'string' },
        message: { type: 'string' }
      }
    }
  })
  async resumeExecution(
    @Param('instanceId') instanceId: string,
    @User() user: UserInfo
  ): Promise<ExecutionResult> {
    const context: ExecutionContext = {
      instanceId,
      userId: user.id,
      userName: user.name
    };

    return this.executionEngine.resumeExecution(instanceId, context);
  }

  @Post(':instanceId/cancel')
  @Public()
  @ApiOperation({ 
    summary: 'Cancel workflow execution',
    description: 'Cancels the execution of a workflow instance, stopping all pending and running steps.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Execution cancelled successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        instanceId: { type: 'string' },
        executionState: { type: 'string' },
        message: { type: 'string' }
      }
    }
  })
  async cancelExecution(
    @Param('instanceId') instanceId: string,
    @User() user: UserInfo
  ): Promise<ExecutionResult> {
    const context: ExecutionContext = {
      instanceId,
      userId: user.id,
      userName: user.name
    };

    return this.executionEngine.cancelExecution(instanceId, context);
  }

  @Post(':instanceId/retry')
  @Public()
  @ApiOperation({ 
    summary: 'Retry workflow execution',
    description: 'Retries the execution of a failed workflow instance, resetting all steps to pending state.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Execution retry initiated successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        instanceId: { type: 'string' },
        executionState: { type: 'string' },
        message: { type: 'string' }
      }
    }
  })
  async retryExecution(
    @Param('instanceId') instanceId: string,
    @User() user: UserInfo
  ): Promise<ExecutionResult> {
    const context: ExecutionContext = {
      instanceId,
      userId: user.id,
      userName: user.name
    };

    return this.executionEngine.retryExecution(instanceId, context);
  }

  @Get(':instanceId/status')
  @Public()
  @ApiOperation({ 
    summary: 'Get execution status',
    description: 'Retrieves the current execution status of a workflow instance including progress and metrics.'
  })
  @ApiParam({ name: 'instanceId', description: 'Instance UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Execution status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        instanceId: { type: 'string' },
        currentStepIndex: { type: 'number' },
        totalSteps: { type: 'number' },
        completedSteps: { type: 'number' },
        failedSteps: { type: 'number' },
        executionState: { type: 'string' },
        message: { type: 'string' }
      }
    }
  })
  async getExecutionStatus(@Param('instanceId') instanceId: string): Promise<ExecutionResult> {
    return this.executionEngine.getExecutionStatus(instanceId);
  }

  @Post('steps/:stepId/execute')
  @Public()
  @ApiOperation({ 
    summary: 'Execute step',
    description: 'Manually triggers the execution of a specific step within a workflow instance.'
  })
  @ApiParam({ name: 'stepId', description: 'Step UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Step executed successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        stepId: { type: 'string' },
        stepName: { type: 'string' },
        executionState: { type: 'string' },
        duration: { type: 'number' },
        message: { type: 'string' }
      }
    }
  })
  async executeStep(
    @Param('stepId') stepId: string,
    @User() user: UserInfo
  ): Promise<StepExecutionResult> {
    const context: ExecutionContext = {
      instanceId: '', // Will be set by the service
      userId: user.id,
      userName: user.name
    };

    // Get the step to find the instance ID
    const step = await this.executionEngine.getStepExecutionStatus(stepId);
    context.instanceId = step.stepId; // This is a simplified approach

    return this.executionEngine.executeStep(stepId as any, context);
  }

  @Post('steps/:stepId/skip')
  @Public()
  @ApiOperation({ 
    summary: 'Skip step',
    description: 'Skips the execution of a specific step within a workflow instance.'
  })
  @ApiParam({ name: 'stepId', description: 'Step UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Step skipped successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        stepId: { type: 'string' },
        stepName: { type: 'string' },
        executionState: { type: 'string' },
        message: { type: 'string' }
      }
    }
  })
  async skipStep(
    @Param('stepId') stepId: string,
    @User() user: UserInfo
  ): Promise<StepExecutionResult> {
    const context: ExecutionContext = {
      instanceId: '', // Will be set by the service
      userId: user.id,
      userName: user.name
    };

    return this.executionEngine.skipStep(stepId, context);
  }

  @Post('steps/:stepId/retry')
  @Public()
  @ApiOperation({ 
    summary: 'Retry step',
    description: 'Retries the execution of a failed step within a workflow instance.'
  })
  @ApiParam({ name: 'stepId', description: 'Step UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Step retry initiated successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        stepId: { type: 'string' },
        stepName: { type: 'string' },
        executionState: { type: 'string' },
        duration: { type: 'number' },
        message: { type: 'string' }
      }
    }
  })
  async retryStep(
    @Param('stepId') stepId: string,
    @User() user: UserInfo
  ): Promise<StepExecutionResult> {
    const context: ExecutionContext = {
      instanceId: '', // Will be set by the service
      userId: user.id,
      userName: user.name
    };

    return this.executionEngine.retryStep(stepId, context);
  }

  @Get('steps/:stepId/status')
  @Public()
  @ApiOperation({ 
    summary: 'Get step execution status',
    description: 'Retrieves the current execution status of a specific step within a workflow instance.'
  })
  @ApiParam({ name: 'stepId', description: 'Step UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Step status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        stepId: { type: 'string' },
        stepName: { type: 'string' },
        executionState: { type: 'string' },
        duration: { type: 'number' },
        message: { type: 'string' }
      }
    }
  })
  async getStepExecutionStatus(@Param('stepId') stepId: string): Promise<StepExecutionResult> {
    return this.executionEngine.getStepExecutionStatus(stepId);
  }
} 