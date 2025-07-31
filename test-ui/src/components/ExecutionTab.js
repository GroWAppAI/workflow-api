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
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import { 
  PlayArrow, 
  Stop, 
  List, 
  ExpandMore
} from '@mui/icons-material';
import ReactJson from '@microlink/react-json-view';
import { api } from '../api/client';

function ExecutionTab({ onNotification }) {
  const [loading, setLoading] = useState(false);
  const [runData, setRunData] = useState({
    workflowInstanceId: '',
    inputs: {
      amount: 1000,
      currency: 'USD',
      description: 'Test execution'
    }
  });
  const [executionResult, setExecutionResult] = useState(null);
  const [executionsList, setExecutionsList] = useState(null);
  const [workflowAnalysis, setWorkflowAnalysis] = useState(null);
  const [mapId, setMapId] = useState('');
  const [cancelExecId, setCancelExecId] = useState('');

  const analyzeWorkflow = async () => {
    if (!runData.workflowInstanceId) {
      onNotification('Please enter a workflow instance ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.analyzeWorkflow(runData.workflowInstanceId);
      setWorkflowAnalysis(response.data);
      onNotification('Workflow analysis completed!', 'success');
    } catch (error) {
      onNotification(`Analysis failed: ${error.message}`, 'error');
      setWorkflowAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  const runWorkflow = async () => {
    if (!runData.workflowInstanceId) {
      onNotification('Please enter a workflow instance ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.runWorkflow(runData);
      setExecutionResult(response.data);
      onNotification('Workflow execution started!', 'success');
    } catch (error) {
      onNotification(`Execution failed: ${error.message}`, 'error');
      setExecutionResult(null);
    } finally {
      setLoading(false);
    }
  };

  const cancelExecution = async () => {
    if (!cancelExecId) {
      onNotification('Please enter an execution ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      await api.cancelExecution(cancelExecId);
      onNotification('Execution cancelled successfully!', 'success');
    } catch (error) {
      onNotification(`Cancel failed: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const listExecutions = async () => {
    if (!mapId) {
      onNotification('Please enter a mapping ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.listExecutions(mapId);
      setExecutionsList(response.data);
      onNotification('Executions list retrieved!', 'success');
    } catch (error) {
      onNotification(`List failed: ${error.message}`, 'error');
      setExecutionsList(null);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    if (field.startsWith('inputs.')) {
      const inputField = field.replace('inputs.', '');
      setRunData(prev => ({
        ...prev,
        inputs: {
          ...prev.inputs,
          [inputField]: value
        }
      }));
    } else {
      setRunData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Workflow Execution
      </Typography>

      <Grid container spacing={3}>
        {/* Run Workflow */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Run Workflow
              </Typography>
              
              <TextField
                fullWidth
                label="Workflow Instance ID"
                value={runData.workflowInstanceId}
                onChange={(e) => handleInputChange('workflowInstanceId', e.target.value)}
                placeholder="Enter workflow ID or mapping UUID"
                sx={{ mb: 2 }}
              />

              <Typography variant="subtitle2" gutterBottom>
                Input Parameters:
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Amount"
                    type="number"
                    value={runData.inputs.amount}
                    onChange={(e) => handleInputChange('inputs.amount', parseInt(e.target.value))}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Currency"
                    value={runData.inputs.currency}
                    onChange={(e) => handleInputChange('inputs.currency', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    value={runData.inputs.description}
                    onChange={(e) => handleInputChange('inputs.description', e.target.value)}
                  />
                </Grid>
              </Grid>

              <Box sx={{ display: 'flex', gap: 1, mt: 3 }}>
                <Button
                  variant="outlined"
                  onClick={analyzeWorkflow}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <List />}
                  sx={{ flex: 1 }}
                >
                  Analyze
                </Button>
                <Button
                  variant="contained"
                  onClick={runWorkflow}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <PlayArrow />}
                  sx={{ flex: 2 }}
                >
                  Run Workflow
                </Button>
              </Box>

              {workflowAnalysis && (
                <Box sx={{ mt: 2, p: 2, bgcolor: 'background.paper', borderRadius: 1, border: 1, borderColor: 'divider' }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Workflow Analysis: {workflowAnalysis.name}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                    <Chip 
                      label={workflowAnalysis.active ? 'Active' : 'Inactive'}
                      color={workflowAnalysis.active ? 'success' : 'warning'}
                    />
                    <Chip 
                      label={workflowAnalysis.canExecuteViaAPI ? 'API Executable' : 'Not API Executable'}
                      color={workflowAnalysis.canExecuteViaAPI ? 'success' : 'error'}
                    />
                  </Box>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>Triggers:</strong> 
                    {workflowAnalysis.triggerAnalysis.hasManualTrigger && ' Manual'}
                    {workflowAnalysis.triggerAnalysis.hasWebhookTrigger && ' Webhook'}
                    {workflowAnalysis.triggerAnalysis.hasScheduleTrigger && ' Schedule'}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    <strong>Guidance:</strong>
                  </Typography>
                  {workflowAnalysis.executionGuidance.map((guidance, index) => (
                    <Typography key={index} variant="body2" sx={{ ml: 1, fontSize: '0.875rem' }}>
                      {guidance}
                    </Typography>
                  ))}
                </Box>
              )}

              {executionResult && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Execution Started:
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Chip 
                      label={`ID: ${executionResult.id}`}
                      color="primary"
                      sx={{ mr: 1 }}
                    />
                    <Chip 
                      label={executionResult.status}
                      color={
                        executionResult.status === 'success' ? 'success' : 
                        executionResult.status === 'error' ? 'error' : 
                        executionResult.status === 'running' ? 'warning' : 'default'
                      }
                    />
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Execution Management */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Execution Management
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Cancel Execution:
                </Typography>
                <TextField
                  fullWidth
                  label="Execution ID"
                  value={cancelExecId}
                  onChange={(e) => setCancelExecId(e.target.value)}
                  placeholder="Enter execution ID to cancel"
                  sx={{ mb: 2 }}
                />
                <Button
                  variant="outlined"
                  color="error"
                  onClick={cancelExecution}
                  disabled={loading || !cancelExecId}
                  startIcon={loading ? <CircularProgress size={20} /> : <Stop />}
                  fullWidth
                >
                  Cancel Execution
                </Button>
              </Box>

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  List Executions:
                </Typography>
                <TextField
                  fullWidth
                  label="Mapping ID"
                  value={mapId}
                  onChange={(e) => setMapId(e.target.value)}
                  placeholder="Enter workflow mapping ID"
                  sx={{ mb: 2 }}
                />
                <Button
                  variant="contained"
                  onClick={listExecutions}
                  disabled={loading || !mapId}
                  startIcon={loading ? <CircularProgress size={20} /> : <List />}
                  fullWidth
                >
                  List Executions
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Results Display */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Execution Results
              </Typography>

              {executionResult && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Execution Result (ID: {executionResult.id})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={executionResult}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {executionsList && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Executions List ({executionsList.length} items)
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={executionsList}
                      theme="rjv-default"
                      collapsed={2}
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

export default ExecutionTab; 