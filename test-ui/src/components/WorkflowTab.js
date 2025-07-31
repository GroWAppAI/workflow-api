import React, { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  TextField,
  Grid,
  CircularProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import { 
  Visibility, 
  Add, 
  List, 
  PowerSettingsNew,
  ExpandMore
} from '@mui/icons-material';
import ReactJson from '@microlink/react-json-view';
import { api } from '../api/client';

function WorkflowTab({ onNotification }) {
  const [loading, setLoading] = useState(false);
  const [workflowData, setWorkflowData] = useState({
    name: '',
    active: false,
    nodes: [],
    connections: {},
    settings: {
      executionOrder: 'v1',
      executionTimeout: 3600,
      timezone: 'UTC',
      saveExecutionProgress: true,
      saveManualExecutions: true,
      saveDataErrorExecution: 'all',
      saveDataSuccessExecution: 'all'
    },
    tags: []
  });
  const [previewData, setPreviewData] = useState(null);
  const [createdWorkflow, setCreatedWorkflow] = useState(null);
  const [workflowsList, setWorkflowsList] = useState(null);
  const [viewWorkflowId, setViewWorkflowId] = useState('');
  const [viewedWorkflow, setViewedWorkflow] = useState(null);

  const previewTemplateWorkflow = async () => {
    setLoading(true);
    try {
      // Convert n8n workflow data to template request format for preview
      const templateRequest = {
        projectId: 'preview-project',
        projectType: 'automation',
        category: 'api-test',
        roles: ['admin'],
        deviceTypes: ['web'],
        metadata: {
          description: 'Preview of n8n workflow',
          workflowName: workflowData.name || 'Preview Workflow'
        }
      };
      const response = await api.previewWorkflow(templateRequest);
      setPreviewData(response.data);
      onNotification('Template workflow preview generated!', 'success');
    } catch (error) {
      onNotification(`Template preview failed: ${error.message}`, 'error');
      setPreviewData(null);
    } finally {
      setLoading(false);
    }
  };

  const previewN8nWorkflow = async () => {
    setLoading(true);
    try {
      // Show the n8n workflow data that would be sent
      setPreviewData({
        n8nPayload: workflowData,
        template: null,
        appliedStages: []
      });
      onNotification('n8n workflow structure preview generated!', 'info');
    } catch (error) {
      onNotification(`n8n preview failed: ${error.message}`, 'error');
      setPreviewData(null);
    } finally {
      setLoading(false);
    }
  };

  const createTemplateWorkflow = async () => {
    setLoading(true);
    try {
      // Convert n8n workflow data to template request format
      const templateRequest = {
        projectId: `n8n-project-${Date.now()}`,
        projectType: 'automation',
        category: 'api-created',
        roles: ['admin'],
        deviceTypes: ['web'],
        metadata: {
          description: 'Workflow created via n8n UI',
          workflowName: workflowData.name || 'API Created Workflow',
          originalN8nData: workflowData
        }
      };
      const response = await api.createWorkflow(templateRequest);
      setCreatedWorkflow(response.data);
      onNotification('Template-based workflow created successfully!', 'success');
    } catch (error) {
      onNotification(`Template creation failed: ${error.message}`, 'error');
      setCreatedWorkflow(null);
    } finally {
      setLoading(false);
    }
  };

  const createN8nWorkflow = async () => {
    setLoading(true);
    try {
      // Create workflow directly on n8n (we need a direct n8n endpoint for this)
      const response = await api.createN8nWorkflow(workflowData);
      setCreatedWorkflow(response.data);
      onNotification('n8n workflow created successfully!', 'success');
    } catch (error) {
      onNotification(`n8n creation failed: ${error.message}`, 'error');
      setCreatedWorkflow(null);
    } finally {
      setLoading(false);
    }
  };

  const listWorkflows = async () => {
    setLoading(true);
    try {
      const response = await api.listWorkflows();
      setWorkflowsList(response.data);
      onNotification('Workflows list retrieved!', 'success');
    } catch (error) {
      onNotification(`List failed: ${error.message}`, 'error');
      setWorkflowsList(null);
    } finally {
      setLoading(false);
    }
  };

  const viewWorkflow = async () => {
    if (!viewWorkflowId) {
      onNotification('Please enter a workflow ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.viewWorkflow(viewWorkflowId);
      setViewedWorkflow(response.data);
      onNotification('Workflow details retrieved!', 'success');
    } catch (error) {
      onNotification(`View failed: ${error.message}`, 'error');
      setViewedWorkflow(null);
    } finally {
      setLoading(false);
    }
  };

  const activateWorkflow = async (workflowId, active) => {
    setLoading(true);
    try {
      await api.activateWorkflow({ workflowId, active });
      onNotification(`Workflow ${active ? 'activated' : 'deactivated'} successfully!`, 'success');
    } catch (error) {
      onNotification(`Activation failed: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setWorkflowData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setWorkflowData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        🔄 Live Workflow Management
      </Typography>
      <Typography variant="body1" color="text.secondary" gutterBottom sx={{ mb: 3 }}>
        Manage workflows directly on n8n.apps.getapp.sh - All changes are applied to the live instance
      </Typography>

      <Grid container spacing={3}>
        {/* n8n Workflow Configuration */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                🔧 n8n Workflow Configuration
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Create workflows directly on the live n8n instance
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Workflow Name"
                    value={workflowData.name || ''}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Enter workflow name (e.g., 'My Test Workflow')"
                  />
                </Grid>
                
                <Grid item xs={6}>
                  <FormControl fullWidth>
                    <InputLabel>Active Status</InputLabel>
                    <Select
                      value={workflowData.active || false}
                      onChange={(e) => handleInputChange('active', e.target.value)}
                    >
                      <MenuItem value={false}>Inactive</MenuItem>
                      <MenuItem value={true}>Active</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                
                <Grid item xs={6}>
                  <FormControl fullWidth>
                    <InputLabel>Execution Order</InputLabel>
                    <Select
                      value={workflowData.settings?.executionOrder || 'v1'}
                      onChange={(e) => handleInputChange('settings.executionOrder', e.target.value)}
                    >
                      <MenuItem value="v0">v0 (Legacy)</MenuItem>
                      <MenuItem value="v1">v1 (Current)</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Execution Timeout (seconds)"
                    type="number"
                    value={workflowData.settings?.executionTimeout || 3600}
                    onChange={(e) => handleInputChange('settings.executionTimeout', parseInt(e.target.value))}
                  />
                </Grid>
                
                <Grid item xs={6}>
                  <FormControl fullWidth>
                    <InputLabel>Timezone</InputLabel>
                    <Select
                      value={workflowData.settings?.timezone || 'UTC'}
                      onChange={(e) => handleInputChange('settings.timezone', e.target.value)}
                    >
                      <MenuItem value="UTC">UTC</MenuItem>
                      <MenuItem value="America/New_York">America/New_York</MenuItem>
                      <MenuItem value="Europe/London">Europe/London</MenuItem>
                      <MenuItem value="Asia/Jerusalem">Asia/Jerusalem</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Workflow Tags (comma-separated):</strong>
                  </Typography>
                  <TextField
                    fullWidth
                    label="Tags"
                    value={workflowData.tags ? workflowData.tags.join(', ') : ''}
                    onChange={(e) => handleInputChange('tags', e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag))}
                    placeholder="test, automation, api"
                  />
                </Grid>
                
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Workflow Nodes (JSON):</strong>
                  </Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={4}
                    label="Nodes Configuration"
                    value={JSON.stringify(workflowData.nodes || [], null, 2)}
                    onChange={(e) => {
                      try {
                        const nodes = JSON.parse(e.target.value);
                        handleInputChange('nodes', nodes);
                      } catch (error) {
                        // Invalid JSON, don't update
                      }
                    }}
                    placeholder='[{"id": "start", "type": "n8n-nodes-base.manualTrigger", "position": [250, 300]}]'
                  />
                </Grid>
                
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    <strong>Workflow Connections (JSON):</strong>
                  </Typography>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Connections Configuration"
                    value={JSON.stringify(workflowData.connections || {}, null, 2)}
                    onChange={(e) => {
                      try {
                        const connections = JSON.parse(e.target.value);
                        handleInputChange('connections', connections);
                      } catch (error) {
                        // Invalid JSON, don't update
                      }
                    }}
                    placeholder='{"start": {"main": [[{"node": "end", "type": "main", "index": 0}]]}}'
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle2" gutterBottom>
                  📋 Load Templates:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => {
                      // Set a basic workflow template matching real n8n structure
                      setWorkflowData({
                        name: 'API Test Workflow - ' + new Date().toLocaleTimeString(),
                        active: false,
                        nodes: [
                          {
                            id: 'manual-trigger',
                            type: 'n8n-nodes-base.manualTrigger',
                            typeVersion: 1,
                            position: [250, 300],
                            parameters: {}
                          },
                          {
                            id: 'no-op',
                            type: 'n8n-nodes-base.noOp',
                            typeVersion: 1,
                            position: [450, 300],
                            parameters: {}
                          }
                        ],
                        connections: {
                          'manual-trigger': {
                            main: [[{
                              node: 'no-op',
                              type: 'main',
                              index: 0
                            }]]
                          }
                        },
                        settings: {
                          executionOrder: 'v1',
                          executionTimeout: 3600,
                          timezone: 'UTC',
                          saveExecutionProgress: true,
                          saveManualExecutions: true,
                          saveDataErrorExecution: 'all',
                          saveDataSuccessExecution: 'all'
                        },
                        tags: ['api-test', 'created-via-ui']
                      });
                      onNotification('Basic template loaded!', 'info');
                    }}
                    startIcon={<Add />}
                  >
                    Basic Template
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() => {
                      // Set an HTTP request workflow template
                      setWorkflowData({
                        name: 'HTTP Request Workflow - ' + new Date().toLocaleTimeString(),
                        active: false,
                        nodes: [
                          {
                            id: 'webhook-trigger',
                            type: 'n8n-nodes-base.webhook',
                            typeVersion: 2,
                            position: [250, 300],
                            parameters: {
                              path: 'webhook-test',
                              responseMode: 'responseNode'
                            }
                          },
                          {
                            id: 'http-request',
                            type: 'n8n-nodes-base.httpRequest',
                            typeVersion: 4.2,
                            position: [450, 300],
                            parameters: {
                              url: 'https://jsonplaceholder.typicode.com/posts/1',
                              options: {}
                            }
                          },
                          {
                            id: 'webhook-response',
                            type: 'n8n-nodes-base.respondToWebhook',
                            typeVersion: 1.4,
                            position: [650, 300],
                            parameters: {
                              respondWith: 'json'
                            }
                          }
                        ],
                        connections: {
                          'webhook-trigger': {
                            main: [[{
                              node: 'http-request',
                              type: 'main',
                              index: 0
                            }]]
                          },
                          'http-request': {
                            main: [[{
                              node: 'webhook-response',
                              type: 'main',
                              index: 0
                            }]]
                          }
                        },
                        settings: {
                          executionOrder: 'v1',
                          executionTimeout: 3600,
                          timezone: 'UTC',
                          saveExecutionProgress: true,
                          saveManualExecutions: true,
                          saveDataErrorExecution: 'all',
                          saveDataSuccessExecution: 'all'
                        },
                        tags: ['api-test', 'webhook', 'http-request']
                      });
                      onNotification('HTTP template loaded!', 'info');
                    }}
                    startIcon={<Add />}
                  >
                    HTTP Template
                  </Button>
                </Box>

                <Typography variant="subtitle2" gutterBottom>
                  👁️ Preview Options:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={previewN8nWorkflow}
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={20} /> : <Visibility />}
                  >
                    Preview n8n Structure
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={previewTemplateWorkflow}
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={20} /> : <Visibility />}
                  >
                    Preview Template
                  </Button>
                </Box>

                <Typography variant="subtitle2" gutterBottom>
                  🚀 Create Workflow:
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={createN8nWorkflow}
                    disabled={loading || !workflowData.name}
                    startIcon={loading ? <CircularProgress size={20} /> : <Add />}
                  >
                    Create on n8n
                  </Button>
                  <Button
                    variant="contained"
                    color="secondary"
                    size="small"
                    onClick={createTemplateWorkflow}
                    disabled={loading || !workflowData.name}
                    startIcon={loading ? <CircularProgress size={20} /> : <Add />}
                  >
                    Create via Template
                  </Button>
                </Box>
              </Box>
              
              <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  <strong>💡 Tips:</strong><br/>
                  • Use "Load Template" to get a basic workflow structure<br/>
                  • Nodes and connections must be valid JSON<br/>
                  • Created workflows will appear in the live n8n instance<br/>
                  • Use the n8n UI to design complex workflows
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Workflow Operations */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Workflow Operations
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Button
                  variant="contained"
                  onClick={listWorkflows}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <List />}
                  fullWidth
                  sx={{ mb: 2 }}
                >
                  List All Workflows
                </Button>

                <TextField
                  fullWidth
                  label="Workflow ID"
                  value={viewWorkflowId}
                  onChange={(e) => setViewWorkflowId(e.target.value)}
                  placeholder="Enter workflow ID to view"
                  sx={{ mb: 2 }}
                />
                <Button
                  variant="outlined"
                  onClick={viewWorkflow}
                  disabled={loading || !viewWorkflowId}
                  startIcon={loading ? <CircularProgress size={20} /> : <Visibility />}
                  fullWidth
                >
                  View Workflow
                </Button>
              </Box>

              {createdWorkflow && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Quick Actions for Created Workflow:
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => activateWorkflow(createdWorkflow.n8nWorkflowId, true)}
                      startIcon={<PowerSettingsNew />}
                    >
                      Activate
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => activateWorkflow(createdWorkflow.n8nWorkflowId, false)}
                      startIcon={<PowerSettingsNew />}
                    >
                      Deactivate
                    </Button>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Results Display */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Results
              </Typography>

              {previewData && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>Preview Data</Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={previewData}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {createdWorkflow && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Created Workflow (ID: {createdWorkflow.n8nWorkflowId})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={createdWorkflow}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {workflowsList && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      n8n Workflows ({workflowsList.length} items) - Live Data from n8n.apps.getapp.sh
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box sx={{ mb: 2 }}>
                      {workflowsList.map((workflow, index) => (
                        <Card key={workflow.id || index} sx={{ mb: 2, border: '1px solid #e0e0e0' }}>
                          <CardContent>
                            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                              <Typography variant="h6" sx={{ flexGrow: 1 }}>
                                {workflow.name}
                              </Typography>
                              <Chip 
                                label={workflow.active ? 'Active' : 'Inactive'} 
                                color={workflow.active ? 'success' : 'default'}
                                size="small"
                              />
                              {workflow.isArchived && (
                                <Chip 
                                  label="Archived" 
                                  color="warning"
                                  size="small"
                                  sx={{ ml: 1 }}
                                />
                              )}
                            </Box>
                            
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              <strong>ID:</strong> {workflow.id}
                            </Typography>
                            
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              <strong>Created:</strong> {new Date(workflow.createdAt).toLocaleString()}
                            </Typography>
                            
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              <strong>Updated:</strong> {new Date(workflow.updatedAt).toLocaleString()}
                            </Typography>
                            
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              <strong>Nodes:</strong> {workflow.nodes ? workflow.nodes.length : 0} nodes
                            </Typography>
                            
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                              <strong>Triggers:</strong> {workflow.triggerCount || 0}
                            </Typography>
                            
                            {workflow._source && (
                              <Typography variant="body2" color="primary" sx={{ mb: 1 }}>
                                <strong>Source:</strong> {workflow._source}
                              </Typography>
                            )}
                            
                            {workflow.tags && workflow.tags.length > 0 && (
                              <Box sx={{ mt: 1 }}>
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                                  <strong>Tags:</strong>
                                </Typography>
                                {workflow.tags.map((tag, tagIndex) => (
                                  <Chip 
                                    key={tagIndex}
                                    label={tag}
                                    size="small"
                                    variant="outlined"
                                    sx={{ mr: 0.5, mb: 0.5 }}
                                  />
                                ))}
                              </Box>
                            )}
                            
                            <Accordion sx={{ mt: 1 }}>
                              <AccordionSummary expandIcon={<ExpandMore />}>
                                <Typography variant="body2">
                                  View Full JSON Data
                                </Typography>
                              </AccordionSummary>
                              <AccordionDetails>
                                <ReactJson
                                  src={workflow}
                                  theme="rjv-default"
                                  collapsed={2}
                                  displayDataTypes={false}
                                  displayObjectSize={false}
                                  enableClipboard={false}
                                />
                              </AccordionDetails>
                            </Accordion>
                          </CardContent>
                        </Card>
                      ))}
                    </Box>
                  </AccordionDetails>
                </Accordion>
              )}

              {viewedWorkflow && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Workflow Details (ID: {viewedWorkflow.id})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={viewedWorkflow}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default WorkflowTab; 