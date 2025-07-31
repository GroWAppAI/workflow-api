# NestJS API Test UI

A comprehensive React-based testing interface for the GetApp ⇄ n8n Workflow Orchestrator API.

## Features

### 🏥 Health & Status
- n8n health checks
- Execution status monitoring
- Real-time status updates

### 🔧 Workflow Management
- Preview workflows before creation
- Create and configure workflows
- Activate/deactivate workflows
- List and view workflow details
- Archive workflows

### ▶️ Execution Management
- Run workflows with custom inputs
- Cancel running executions
- List execution history
- Monitor execution status

### ✅ Approval Flow
- Create approval requests
- Submit approval decisions
- List pending approvals
- Manage approval workflows

### 🚀 Advanced Features
- Generate embed URLs
- Deploy workflows to agents
- Compare workflow versions
- Upgrade and rollback workflows

## Setup Instructions

### Prerequisites
- Node.js (v16 or later)
- npm or yarn
- Running NestJS API server

### Installation

1. Navigate to the test-ui directory:
   ```bash
   cd test-ui
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

4. Open your browser and navigate to:
   ```
   http://localhost:3001
   ```

### Configuration

The UI is configured to connect to your NestJS API at `http://localhost:3000` by default. If your API is running on a different port or host, you can set the `REACT_APP_API_URL` environment variable:

```bash
REACT_APP_API_URL=http://localhost:3000 npm start
```

## Usage Guide

### 1. Health & Status Tab
- Click "Check Health" to verify n8n connectivity
- Enter an execution ID to check its status
- Monitor the health of your n8n instance

### 2. Workflow Management Tab
- Configure workflow parameters in the left panel
- Click "Preview" to see the workflow before creation
- Click "Create" to create the workflow in n8n
- Use the operations panel to list and view workflows
- Quick actions are available for created workflows

### 3. Execution Tab
- Enter a workflow ID or mapping UUID
- Configure input parameters
- Click "Run Workflow" to execute
- Monitor execution progress
- Cancel running executions if needed

### 4. Approval Flow Tab
- Create approval requests for workflows
- Submit approval decisions (approve/reject)
- List pending approvals for workflows

### 5. Advanced Features Tab
- Generate embed URLs for workflow UI integration
- Deploy workflows to agents
- Compare different workflow versions
- Upgrade workflows to new versions
- Rollback workflows to previous versions

## API Integration

The UI communicates with your NestJS API through the following endpoints:

- **Health**: `GET /workflow/health`
- **Workflows**: `POST /workflow/create`, `GET /workflow/list`, etc.
- **Execution**: `POST /workflow/run`, `GET /workflow/executions/:mapId`
- **Approval**: `POST /workflow/approval/request`, `POST /workflow/approval/decision`
- **Advanced**: `GET /workflow/embed/:workflowId`, `POST /workflow/diff`

## Development

### Project Structure
```
test-ui/
├── src/
│   ├── components/          # React components for each tab
│   ├── api/                # API client configuration
│   ├── App.js              # Main application component
│   └── index.js            # Application entry point
├── public/                 # Static assets
└── package.json           # Dependencies and scripts
```

### Adding New Features
1. Create new components in `src/components/`
2. Add API methods to `src/api/client.js`
3. Import and use in the main `App.js`

### Styling
The UI uses Material-UI (MUI) for consistent styling and components. All components follow the Material Design guidelines.

## Troubleshooting

### Common Issues

1. **Connection Refused**: Ensure your NestJS API is running on the correct port
2. **CORS Errors**: Make sure your NestJS API has CORS enabled
3. **API Key Issues**: Verify the API key is correctly configured in the NestJS service

### Debug Mode
Enable debug mode by opening browser developer tools and checking the Network tab for API requests and responses.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the ISC License. 