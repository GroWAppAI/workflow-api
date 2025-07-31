export interface WorkflowStage {
  id: string;
  type: 'intake' | 'approval' | 'agent_action' | 'notify';
  roles: string[];
  action: string;
  target: string;
  message: string;
  timeoutHours: number;
  when: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface WorkflowTemplateDef {
  description?: string;
  stages: WorkflowStage[];
  metadata?: Record<string, any>;
}

export interface N8nNode {
  parameters: Record<string, any>;
  name: string;
  type: string;
  typeVersion: number;
  position: [number, number];
}

export interface N8nWorkflowTemplate {
  name: string;
  nodes: N8nNode[];
  connections: Record<string, any>;
  settings?: Record<string, any>;
  tags?: string[];
}

export function generateN8nWorkflow(templateDef: WorkflowTemplateDef, context: Record<string, any>): N8nWorkflowTemplate {
  const nodes: N8nNode[] = [];
  const connections: Record<string, any> = {};
  let lastNodeId = 0;

  // Start node
  nodes.push({
    parameters: {
      webhookPath: `workflow/${context.projectId}/${context.category}`,
      responseMode: 'responseNode',
      options: {},
    },
    name: 'Webhook',
    type: 'n8n-nodes-base.webhook',
    typeVersion: 1,
    position: [250, 300],
  });

  // Process each stage
  templateDef.stages.forEach((stage, index) => {
    const yPosition = 300 + (index + 1) * 200;
    lastNodeId++;

    switch (stage.type) {
      case 'approval':
        nodes.push({
          parameters: {
            url: '={{$workflow.settings.approvalUrl}}',
            method: 'POST',
            sendHeaders: true,
            headerParameters: {
              'Content-Type': 'application/json',
            },
            sendBody: true,
            bodyParameters: {
              stageId: stage.id,
              roles: stage.roles,
              message: stage.message,
              timeoutHours: stage.timeoutHours,
              context: '={{$node["Webhook"].json}}',
            },
          },
          name: `Approval_${stage.id}`,
          type: 'n8n-nodes-base.httpRequest',
          typeVersion: 1,
          position: [250, yPosition],
        });
        break;

      case 'agent_action':
        nodes.push({
          parameters: {
            functionCode: `
              const input = $input.all();
              const action = ${JSON.stringify(stage.action)};
              const target = ${JSON.stringify(stage.target)};
              
              // Execute agent action
              return {
                action,
                target,
                input,
                timestamp: new Date().toISOString(),
              };
            `,
          },
          name: `AgentAction_${stage.id}`,
          type: 'n8n-nodes-base.function',
          typeVersion: 1,
          position: [250, yPosition],
        });
        break;

      case 'notify':
        nodes.push({
          parameters: {
            url: '={{$workflow.settings.notifyUrl}}',
            method: 'POST',
            sendHeaders: true,
            headerParameters: {
              'Content-Type': 'application/json',
            },
            sendBody: true,
            bodyParameters: {
              stageId: stage.id,
              message: stage.message,
              roles: stage.roles,
              context: '={{$node["Webhook"].json}}',
            },
          },
          name: `Notify_${stage.id}`,
          type: 'n8n-nodes-base.httpRequest',
          typeVersion: 1,
          position: [250, yPosition],
        });
        break;
    }

    // Add connection from previous node
    if (index === 0) {
      connections['Webhook'] = {
        main: [[
          {
            node: nodes[nodes.length - 1].name,
            type: 'main',
            index: 0,
          },
        ]],
      };
    } else {
      connections[nodes[nodes.length - 2].name] = {
        main: [[
          {
            node: nodes[nodes.length - 1].name,
            type: 'main',
            index: 0,
          },
        ]],
      };
    }
  });

  // Add response node
  nodes.push({
    parameters: {
      keepOnlySet: true,
      values: {
        string: [
          {
            name: 'status',
            value: 'success',
          },
          {
            name: 'message',
            value: 'Workflow completed successfully',
          },
        ],
      },
    },
    name: 'Respond',
    type: 'n8n-nodes-base.set',
    typeVersion: 1,
    position: [250, 300 + (templateDef.stages.length + 1) * 200],
  });

  // Connect last stage to response
  connections[nodes[nodes.length - 2].name] = {
    main: [[
      {
        node: 'Respond',
        type: 'main',
        index: 0,
      },
    ]],
  };

  return {
    name: `${context.projectId}-${context.category}`,
    nodes,
    connections,
    settings: {
      saveExecutionProgress: true,
      saveManualExecutions: true,
      saveDataErrorExecution: 'all',
      saveDataSuccessExecution: 'all',
      executionTimeout: 7200,
      timezone: 'UTC',
    },
    tags: [context.projectId, context.category],
  };
} 