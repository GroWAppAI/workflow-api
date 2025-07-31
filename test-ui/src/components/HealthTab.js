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
  Chip
} from '@mui/material';
import { HealthAndSafety, PlayArrow } from '@mui/icons-material';
import ReactJson from '@microlink/react-json-view';
import { api } from '../api/client';

function HealthTab({ onNotification }) {
  const [loading, setLoading] = useState(false);
  const [healthData, setHealthData] = useState(null);
  const [executionId, setExecutionId] = useState('');
  const [executionData, setExecutionData] = useState(null);

  const checkHealth = async () => {
    setLoading(true);
    try {
      const response = await api.getHealth();
      setHealthData(response.data);
      onNotification('Health check successful!', 'success');
    } catch (error) {
      onNotification(`Health check failed: ${error.message}`, 'error');
      setHealthData(null);
    } finally {
      setLoading(false);
    }
  };

  const checkExecutionStatus = async () => {
    if (!executionId) {
      onNotification('Please enter an execution ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.getExecutionStatus(executionId);
      setExecutionData(response.data);
      onNotification('Execution status retrieved!', 'success');
    } catch (error) {
      onNotification(`Failed to get execution status: ${error.message}`, 'error');
      setExecutionData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Health & Status Monitoring
      </Typography>

      <Grid container spacing={3}>
        {/* Health Check */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <HealthAndSafety sx={{ mr: 1, verticalAlign: 'middle' }} />
                🌐 Live n8n Connection Test
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Test the real-time connection to n8n.apps.getapp.sh using your JWT token
              </Typography>
              
              <Box sx={{ bgcolor: '#e3f2fd', p: 2, borderRadius: 1, mb: 2 }}>
                <Typography variant="body2" color="primary">
                  <strong>💡 What this tests:</strong>
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  • Connection to live n8n instance<br/>
                  • JWT token authentication<br/>
                  • API version and instance details<br/>
                  • Real-time system status
                </Typography>
              </Box>
              
              <Button
                variant="contained"
                onClick={checkHealth}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <PlayArrow />}
                sx={{ mt: 2 }}
              >
                Check Health
              </Button>

              {healthData && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    n8n Connection Status:
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Chip 
                      label={healthData.status} 
                      color={healthData.status === 'ok' ? 'success' : 'error'}
                      sx={{ mr: 1, mb: 1 }}
                    />
                    <Chip 
                      label={`Version: ${healthData.version}`} 
                      variant="outlined"
                      sx={{ mr: 1, mb: 1 }}
                    />
                    {healthData.n8nUrl && (
                      <Chip 
                        label={`URL: ${healthData.n8nUrl}`} 
                        variant="outlined"
                        color="primary"
                        sx={{ mr: 1, mb: 1 }}
                      />
                    )}
                    {healthData.instanceId && (
                      <Chip 
                        label={`Instance: ${healthData.instanceId}`} 
                        variant="outlined"
                        color="secondary"
                        sx={{ mr: 1, mb: 1 }}
                      />
                    )}
                  </Box>
                  
                  <Card sx={{ bgcolor: '#f5f5f5', p: 2, mb: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      <strong>Connection Details:</strong>
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      🌐 <strong>n8n Instance:</strong> {healthData.n8nUrl || 'Not available'}
                    </Typography>
                    <Typography variant="body2">
                      🔧 <strong>Version:</strong> {healthData.version}
                    </Typography>
                    <Typography variant="body2">
                      🆔 <strong>Instance ID:</strong> {healthData.instanceId || 'Not available'}
                    </Typography>
                    <Typography variant="body2">
                      ✅ <strong>Status:</strong> Connected to live n8n instance
                    </Typography>
                    <Typography variant="body2">
                      🔑 <strong>Authentication:</strong> JWT Token from N8N_API_KEYS
                    </Typography>
                  </Card>
                  
                  <ReactJson
                    src={healthData}
                    theme="rjv-default"
                    collapsed={false}
                    displayDataTypes={false}
                    displayObjectSize={false}
                    enableClipboard={false}
                  />
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Execution Status */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Execution Status
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Check the status of a specific workflow execution
              </Typography>

              <TextField
                fullWidth
                label="Execution ID"
                value={executionId}
                onChange={(e) => setExecutionId(e.target.value)}
                placeholder="Enter execution ID"
                sx={{ mt: 2, mb: 2 }}
              />

              <Button
                variant="contained"
                onClick={checkExecutionStatus}
                disabled={loading || !executionId}
                startIcon={loading ? <CircularProgress size={20} /> : <PlayArrow />}
              >
                Get Status
              </Button>

              {executionData && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Execution Details:
                  </Typography>
                  <Box sx={{ mb: 2 }}>
                    <Chip 
                      label={executionData.status} 
                      color={
                        executionData.status === 'success' ? 'success' : 
                        executionData.status === 'error' ? 'error' : 
                        executionData.status === 'running' ? 'warning' : 'default'
                      }
                      sx={{ mr: 1 }}
                    />
                    <Chip 
                      label={executionData.finished ? 'Finished' : 'Running'} 
                      variant="outlined"
                    />
                  </Box>
                  <ReactJson
                    src={executionData}
                    theme="rjv-default"
                    collapsed={1}
                    displayDataTypes={false}
                    displayObjectSize={false}
                    enableClipboard={false}
                  />
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default HealthTab; 