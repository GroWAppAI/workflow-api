import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { WorkflowService } from './workflow/workflow.service';

async function testN8nIntegration() {
  // Create NestJS application
  const app = await NestFactory.create(AppModule);
  const workflowService = app.get(WorkflowService);

  try {
    // Test 1: Check n8n health
    console.log('\n🔍 Testing n8n health...');
    const health = await workflowService.getHealth();
    console.log('Health status:', health);

    // Test 2: Create a workflow
    console.log('\n📝 Creating test workflow...');
    const createResponse = await workflowService.createWorkflow({
      projectId: 'test-project',
      projectType: 'test',
      category: 'test',
      roles: ['admin'],
      deviceTypes: ['web'],
      metadata: {
        description: 'Test workflow',
      },
    });
    console.log('Created workflow:', createResponse);

    // Test 3: Execute the workflow
    console.log('\n▶️ Executing workflow...');
    const execution = await workflowService.runWorkflow({
      workflowInstanceId: createResponse.n8nWorkflowId.toString(),
      inputs: {
        testInput: 'Hello from test script!',
      },
    });
    console.log('Execution started:', execution);

    // Test 4: Get execution status
    console.log('\n📊 Getting execution status...');
    const status = await workflowService.getExecutionStatus(execution.id.toString());
    console.log('Execution status:', status);

    // Test 5: List executions
    console.log('\n📋 Listing recent executions...');
    const executions = await workflowService.listExecutions(createResponse.mapping.id);
    console.log('Recent executions:', executions);

    // Test 6: Get workflow details
    console.log('\n🔎 Getting workflow details...');
    const workflow = await workflowService.viewWorkflow(createResponse.n8nWorkflowId.toString());
    console.log('Workflow details:', workflow);

    // Test 7: Generate embed URL
    console.log('\n🔗 Generating embed URL...');
    const embedUrl = await workflowService.getEmbedUrl(createResponse.n8nWorkflowId.toString());
    console.log('Embed URL:', embedUrl);

    // Test 8: Deactivate workflow
    console.log('\n⏸️ Deactivating workflow...');
    const deactivated = await workflowService.activateWorkflow({
      workflowId: createResponse.n8nWorkflowId,
      active: false,
    });
    console.log('Workflow deactivated:', deactivated);

    // Test 9: Archive workflow
    console.log('\n📦 Archiving workflow...');
    const archived = await workflowService.archiveWorkflow(createResponse.mapping.id);
    console.log('Workflow archived:', archived);

  } catch (error: any) {
    console.error('❌ Error during testing:', error);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  } finally {
    await app.close();
  }
}

// Run the test
testN8nIntegration().catch(console.error); 