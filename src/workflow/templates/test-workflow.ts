export const testWorkflowTemplate = {
  name: 'Test Workflow',
  nodes: [
    {
      parameters: {
        method: 'POST',
        url: '={{$workflow.settings.webhookUrl}}',
        authentication: 'none',
        sendHeaders: true,
        headerParameters: {
          'Content-Type': 'application/json'
        },
        sendBody: true,
        bodyParameters: {
          input: '={{$json.testInput}}'
        }
      },
      name: 'HTTP Request',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 1,
      position: [250, 300]
    }
  ],
  connections: {},
  settings: {
    webhookUrl: 'https://webhook.site/'
  }
}; 