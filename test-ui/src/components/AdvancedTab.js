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
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Link
} from '@mui/material';
import { 
  Launch, 
  CloudUpload, 
  Compare, 
  Upgrade, 
  Undo, 
  ExpandMore
} from '@mui/icons-material';
import ReactJson from '@microlink/react-json-view';
import { api } from '../api/client';

function AdvancedTab({ onNotification }) {
  const [loading, setLoading] = useState(false);
  const [embedWorkflowId, setEmbedWorkflowId] = useState('');
  const [embedUrl, setEmbedUrl] = useState(null);
  const [deployData, setDeployData] = useState({
    workflowId: '',
    agentId: 'agent-001',
    environment: 'production',
    config: {
      timeout: 300,
      retries: 3
    }
  });
  const [diffData, setDiffData] = useState({
    sourceWorkflowId: '',
    targetWorkflowId: '',
    includeMetadata: true
  });
  const [upgradeData, setUpgradeData] = useState({
    workflowId: '',
    targetVersion: '2.0.0',
    backupCurrent: true
  });
  const [rollbackMapId, setRollbackMapId] = useState('');
  const [deployResult, setDeployResult] = useState(null);
  const [diffResult, setDiffResult] = useState(null);
  const [upgradeResult, setUpgradeResult] = useState(null);
  const [rollbackResult, setRollbackResult] = useState(null);

  // Policy Workflow System state
  const [projectData, setProjectData] = useState({
    projectId: '',
    projectType: 'web-app',
    environment: 'production',
    autoCreateWorkflows: true
  });
  const [projectId, setProjectId] = useState('');
  const [projectType, setProjectType] = useState('web-app');
  const [projectResult, setProjectResult] = useState(null);
  const [projectWorkflows, setProjectWorkflows] = useState(null);
  const [projectStats, setProjectStats] = useState(null);
  const [roleTemplates, setRoleTemplates] = useState(null);
  const [projectPolicy, setProjectPolicy] = useState(null);

  // Policy Management state
  const [policies, setPolicies] = useState([]);
  const [newPolicy, setNewPolicy] = useState({
    name: '',
    description: '',
    projectType: '',
    workflows: []
  });
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [showCreatePolicy, setShowCreatePolicy] = useState(false);
  const [showEditPolicy, setShowEditPolicy] = useState(false);

  const getEmbedUrl = async () => {
    if (!embedWorkflowId) {
      onNotification('Please enter a workflow ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.getEmbedUrl(embedWorkflowId);
      setEmbedUrl(response.data);
      onNotification('Embed URL generated successfully!', 'success');
    } catch (error) {
      onNotification(`Embed URL generation failed: ${error.message}`, 'error');
      setEmbedUrl(null);
    } finally {
      setLoading(false);
    }
  };

  const deployToAgent = async () => {
    if (!deployData.workflowId) {
      onNotification('Please enter a workflow ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.deployToAgent(deployData);
      setDeployResult(response.data);
      onNotification('Deployment initiated successfully!', 'success');
    } catch (error) {
      onNotification(`Deployment failed: ${error.message}`, 'error');
      setDeployResult(null);
    } finally {
      setLoading(false);
    }
  };

  const diffWorkflows = async () => {
    if (!diffData.sourceWorkflowId || !diffData.targetWorkflowId) {
      onNotification('Please enter both workflow IDs', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.diffWorkflows(diffData);
      setDiffResult(response.data);
      onNotification('Workflow diff generated successfully!', 'success');
    } catch (error) {
      onNotification(`Diff generation failed: ${error.message}`, 'error');
      setDiffResult(null);
    } finally {
      setLoading(false);
    }
  };

  const upgradeWorkflow = async () => {
    if (!upgradeData.workflowId) {
      onNotification('Please enter a workflow ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.upgradeWorkflow(upgradeData);
      setUpgradeResult(response.data);
      onNotification('Workflow upgrade completed successfully!', 'success');
    } catch (error) {
      onNotification(`Upgrade failed: ${error.message}`, 'error');
      setUpgradeResult(null);
    } finally {
      setLoading(false);
    }
  };

  const rollbackWorkflow = async () => {
    if (!rollbackMapId) {
      onNotification('Please enter a mapping ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.rollbackWorkflow(rollbackMapId);
      setRollbackResult(response.data);
      onNotification('Workflow rollback completed successfully!', 'success');
    } catch (error) {
      onNotification(`Rollback failed: ${error.message}`, 'error');
      setRollbackResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDeployChange = (field, value) => {
    if (field.startsWith('config.')) {
      const configField = field.replace('config.', '');
      setDeployData(prev => ({
        ...prev,
        config: {
          ...prev.config,
          [configField]: value
        }
      }));
    } else {
      setDeployData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleDiffChange = (field, value) => {
    setDiffData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleUpgradeChange = (field, value) => {
    setUpgradeData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Policy Workflow System functions
  const createDemoWebApp = async () => {
    setLoading(true);
    try {
      const response = await api.createDemoWebApp();
      setProjectResult(response.data);
      onNotification('Demo web app project created successfully!', 'success');
    } catch (error) {
      onNotification(`Demo creation failed: ${error.message}`, 'error');
      setProjectResult(null);
    } finally {
      setLoading(false);
    }
  };

  const createDemoMicroservice = async () => {
    setLoading(true);
    try {
      const response = await api.createDemoMicroservice();
      setProjectResult(response.data);
      onNotification('Demo microservice project created successfully!', 'success');
    } catch (error) {
      onNotification(`Demo creation failed: ${error.message}`, 'error');
      setProjectResult(null);
    } finally {
      setLoading(false);
    }
  };

  const initializeProject = async () => {
    if (!projectData.projectId) {
      onNotification('Please enter a project ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.initializeProject(projectData);
      setProjectResult(response.data);
      onNotification('Project initialized successfully!', 'success');
    } catch (error) {
      onNotification(`Project initialization failed: ${error.message}`, 'error');
      setProjectResult(null);
    } finally {
      setLoading(false);
    }
  };

  const getProjectWorkflows = async () => {
    if (!projectId) {
      onNotification('Please enter a project ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.getProjectWorkflows(projectId);
      setProjectWorkflows(response.data);
      onNotification('Project workflows retrieved successfully!', 'success');
    } catch (error) {
      onNotification(`Failed to get project workflows: ${error.message}`, 'error');
      setProjectWorkflows(null);
    } finally {
      setLoading(false);
    }
  };

  const getProjectStats = async () => {
    if (!projectId) {
      onNotification('Please enter a project ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.getProjectStats(projectId);
      setProjectStats(response.data);
      onNotification('Project stats retrieved successfully!', 'success');
    } catch (error) {
      onNotification(`Failed to get project stats: ${error.message}`, 'error');
      setProjectStats(null);
    } finally {
      setLoading(false);
    }
  };

  const getRoleTemplates = async () => {
    setLoading(true);
    try {
      const response = await api.getRoleTemplates();
      setRoleTemplates(response.data);
      onNotification('Role templates retrieved successfully!', 'success');
    } catch (error) {
      onNotification(`Failed to get role templates: ${error.message}`, 'error');
      setRoleTemplates(null);
    } finally {
      setLoading(false);
    }
  };

  const getProjectPolicy = async () => {
    setLoading(true);
    try {
      const response = await api.getProjectPolicy(projectType);
      setProjectPolicy(response.data);
      onNotification('Project policy retrieved successfully!', 'success');
    } catch (error) {
      onNotification(`Failed to get project policy: ${error.message}`, 'error');
      setProjectPolicy(null);
    } finally {
      setLoading(false);
    }
  };

  const handleProjectChange = (field, value) => {
    setProjectData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Policy Management functions
  const loadPolicies = async () => {
    setLoading(true);
    try {
      const response = await api.listPolicies();
      setPolicies(response.data);
      onNotification('Policies loaded successfully!', 'success');
    } catch (error) {
      onNotification(`Failed to load policies: ${error.message}`, 'error');
      setPolicies([]);
    } finally {
      setLoading(false);
    }
  };

  const createPolicy = async () => {
    setLoading(true);
    try {
      const response = await api.createPolicy(newPolicy);
      setPolicies([response.data, ...policies]);
      setNewPolicy({ name: '', description: '', projectType: '', workflows: [] });
      setShowCreatePolicy(false);
      onNotification('Policy created successfully!', 'success');
    } catch (error) {
      onNotification(`Failed to create policy: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const updatePolicy = async () => {
    setLoading(true);
    try {
      const response = await api.updatePolicy(editingPolicy.id, editingPolicy);
      setPolicies(policies.map(p => p.id === editingPolicy.id ? response.data : p));
      setEditingPolicy(null);
      setShowEditPolicy(false);
      onNotification('Policy updated successfully!', 'success');
    } catch (error) {
      onNotification(`Failed to update policy: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const deletePolicy = async (id) => {
    if (!window.confirm('Are you sure you want to delete this policy?')) return;
    
    setLoading(true);
    try {
      await api.deletePolicy(id);
      setPolicies(policies.filter(p => p.id !== id));
      onNotification('Policy deleted successfully!', 'success');
    } catch (error) {
      onNotification(`Failed to delete policy: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const startEditPolicy = (policy) => {
    setEditingPolicy({ ...policy });
    setShowEditPolicy(true);
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Advanced Features
      </Typography>

      <Grid container spacing={3}>
        {/* Embed URL Generation */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Generate Embed URL
              </Typography>
              
              <TextField
                fullWidth
                label="Workflow ID"
                value={embedWorkflowId}
                onChange={(e) => setEmbedWorkflowId(e.target.value)}
                placeholder="Enter workflow ID"
                sx={{ mb: 2 }}
              />

              <Button
                variant="contained"
                onClick={getEmbedUrl}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <Launch />}
                fullWidth
              >
                Generate Embed URL
              </Button>

              {embedUrl && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Embed URL Generated:
                  </Typography>
                  <Link
                    href={embedUrl.embedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ wordBreak: 'break-all' }}
                  >
                    {embedUrl.embedUrl}
                  </Link>
                  <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                    Expires: {new Date(embedUrl.expires * 1000).toLocaleString()}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Agent Deployment */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Deploy to Agent
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Workflow ID"
                    value={deployData.workflowId}
                    onChange={(e) => handleDeployChange('workflowId', e.target.value)}
                    placeholder="Enter workflow ID"
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Agent ID"
                    value={deployData.agentId}
                    onChange={(e) => handleDeployChange('agentId', e.target.value)}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Environment"
                    value={deployData.environment}
                    onChange={(e) => handleDeployChange('environment', e.target.value)}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Timeout (seconds)"
                    type="number"
                    value={deployData.config.timeout}
                    onChange={(e) => handleDeployChange('config.timeout', parseInt(e.target.value))}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Retries"
                    type="number"
                    value={deployData.config.retries}
                    onChange={(e) => handleDeployChange('config.retries', parseInt(e.target.value))}
                  />
                </Grid>
              </Grid>

              <Button
                variant="contained"
                onClick={deployToAgent}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <CloudUpload />}
                sx={{ mt: 2 }}
                fullWidth
              >
                Deploy to Agent
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Workflow Diff */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Compare Workflows
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Source Workflow ID"
                    value={diffData.sourceWorkflowId}
                    onChange={(e) => handleDiffChange('sourceWorkflowId', e.target.value)}
                    placeholder="Enter source workflow ID"
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Target Workflow ID"
                    value={diffData.targetWorkflowId}
                    onChange={(e) => handleDiffChange('targetWorkflowId', e.target.value)}
                    placeholder="Enter target workflow ID"
                  />
                </Grid>
              </Grid>

              <Button
                variant="contained"
                onClick={diffWorkflows}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <Compare />}
                sx={{ mt: 2 }}
                fullWidth
              >
                Compare Workflows
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Workflow Upgrade & Rollback */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Upgrade & Rollback
              </Typography>

              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Upgrade Workflow:
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Workflow ID"
                      value={upgradeData.workflowId}
                      onChange={(e) => handleUpgradeChange('workflowId', e.target.value)}
                      placeholder="Enter workflow ID"
                    />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField
                      fullWidth
                      label="Target Version"
                      value={upgradeData.targetVersion}
                      onChange={(e) => handleUpgradeChange('targetVersion', e.target.value)}
                    />
                  </Grid>
                </Grid>
                <Button
                  variant="contained"
                  onClick={upgradeWorkflow}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <Upgrade />}
                  sx={{ mt: 2 }}
                  fullWidth
                >
                  Upgrade Workflow
                </Button>
              </Box>

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Rollback Workflow:
                </Typography>
                <TextField
                  fullWidth
                  label="Mapping ID"
                  value={rollbackMapId}
                  onChange={(e) => setRollbackMapId(e.target.value)}
                  placeholder="Enter workflow mapping ID"
                  sx={{ mb: 2 }}
                />
                <Button
                  variant="outlined"
                  color="warning"
                  onClick={rollbackWorkflow}
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <Undo />}
                  fullWidth
                >
                  Rollback Workflow
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Policy Workflow System */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
                🎯 Policy Workflow System
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Create projects with role-based workflows: dev, qa, product-owner, deploy
              </Typography>

              <Grid container spacing={3}>
                {/* Quick Demo Projects */}
                <Grid item xs={12} md={6}>
                  <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 2 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      🚀 Quick Demo Projects
                    </Typography>
                    <Grid container spacing={1}>
                      <Grid item xs={6}>
                        <Button
                          variant="contained"
                          color="primary"
                          onClick={createDemoWebApp}
                          disabled={loading}
                          startIcon={loading ? <CircularProgress size={16} /> : null}
                          fullWidth
                          size="small"
                        >
                          Web App Demo
                        </Button>
                      </Grid>
                      <Grid item xs={6}>
                        <Button
                          variant="contained"
                          color="secondary"
                          onClick={createDemoMicroservice}
                          disabled={loading}
                          startIcon={loading ? <CircularProgress size={16} /> : null}
                          fullWidth
                          size="small"
                        >
                          Microservice Demo
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>
                </Grid>

                {/* Custom Project Creation */}
                <Grid item xs={12} md={6}>
                  <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 2 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      🏗️ Custom Project
                    </Typography>
                    <Grid container spacing={1}>
                      <Grid item xs={6}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Project ID"
                          value={projectData.projectId}
                          onChange={(e) => handleProjectChange('projectId', e.target.value)}
                          placeholder="my-awesome-project"
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <TextField
                          fullWidth
                          size="small"
                          select
                          label="Project Type"
                          value={projectData.projectType}
                          onChange={(e) => handleProjectChange('projectType', e.target.value)}
                          SelectProps={{ native: true }}
                        >
                          <option value="web-app">Web App</option>
                          <option value="microservice">Microservice</option>
                          <option value="api">API</option>
                          <option value="mobile-app">Mobile App</option>
                        </TextField>
                      </Grid>
                      <Grid item xs={12}>
                        <Button
                          variant="outlined"
                          onClick={initializeProject}
                          disabled={loading}
                          startIcon={loading ? <CircularProgress size={16} /> : null}
                          fullWidth
                          size="small"
                        >
                          Initialize Project
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>
                </Grid>

                {/* Project Management */}
                <Grid item xs={12} md={6}>
                  <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 2 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      📊 Project Management
                    </Typography>
                    <Grid container spacing={1}>
                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          size="small"
                          label="Project ID to Query"
                          value={projectId}
                          onChange={(e) => setProjectId(e.target.value)}
                          placeholder="Enter project ID"
                        />
                      </Grid>
                      <Grid item xs={6}>
                        <Button
                          variant="outlined"
                          onClick={getProjectWorkflows}
                          disabled={loading}
                          fullWidth
                          size="small"
                        >
                          Get Workflows
                        </Button>
                      </Grid>
                      <Grid item xs={6}>
                        <Button
                          variant="outlined"
                          onClick={getProjectStats}
                          disabled={loading}
                          fullWidth
                          size="small"
                        >
                          Get Stats
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>
                </Grid>

                {/* System Information */}
                <Grid item xs={12} md={6}>
                  <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 2 }}>
                    <Typography variant="subtitle1" gutterBottom>
                      📚 System Information
                    </Typography>
                    <Grid container spacing={1}>
                      <Grid item xs={6}>
                        <TextField
                          fullWidth
                          size="small"
                          select
                          label="Policy Type"
                          value={projectType}
                          onChange={(e) => setProjectType(e.target.value)}
                          SelectProps={{ native: true }}
                        >
                          <option value="web-app">Web App</option>
                          <option value="microservice">Microservice</option>
                          <option value="api">API</option>
                        </TextField>
                      </Grid>
                      <Grid item xs={6}>
                        <Button
                          variant="outlined"
                          onClick={getProjectPolicy}
                          disabled={loading}
                          fullWidth
                          size="small"
                        >
                          Get Policy
                        </Button>
                      </Grid>
                      <Grid item xs={12}>
                        <Button
                          variant="outlined"
                          onClick={getRoleTemplates}
                          disabled={loading}
                          fullWidth
                          size="small"
                        >
                          Get Role Templates
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Results Display */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Advanced Features Results
              </Typography>

              {deployResult && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Deployment Result (ID: {deployResult.deploymentId})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={deployResult}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {diffResult && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Workflow Diff Results
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={diffResult}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {upgradeResult && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Upgrade Results (Version: {upgradeResult.newVersion})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={upgradeResult}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {rollbackResult && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Rollback Results (ID: {rollbackResult.id})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={rollbackResult}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {/* Policy Workflow Results */}
              {projectResult && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      🎯 Project Created: {projectResult.projectId} ({projectResult.createdWorkflows?.length || 0} workflows)
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={projectResult}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {projectWorkflows && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      📋 Project Workflows ({projectWorkflows.length} workflows)
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={projectWorkflows}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {projectStats && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      📊 Project Stats (Total: {projectStats.totalWorkflows} workflows)
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={projectStats}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {roleTemplates && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      🎭 Role Templates ({roleTemplates.availableRoles?.length || 0} roles)
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={roleTemplates}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {projectPolicy && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      📋 Project Policy: {projectPolicy.projectType} (v{projectPolicy.version})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={projectPolicy}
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

        {/* Policy Management System */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ color: 'primary.main' }}>
                ⚙️ Policy Management System
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Create, edit, and manage project policies that define workflow templates
              </Typography>

              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item>
                  <Button 
                    variant="contained" 
                    color="primary"
                    onClick={loadPolicies}
                    disabled={loading}
                  >
                    📋 Load Policies
                  </Button>
                </Grid>
                <Grid item>
                  <Button 
                    variant="contained" 
                    color="success"
                    onClick={() => setShowCreatePolicy(true)}
                    disabled={loading}
                  >
                    ➕ Create Policy
                  </Button>
                </Grid>
              </Grid>

              {/* Policy List */}
              {policies.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    📝 Existing Policies ({policies.length})
                  </Typography>
                  <Grid container spacing={2}>
                    {policies.map((policy) => (
                      <Grid item xs={12} md={6} key={policy.id}>
                        <Card variant="outlined">
                          <CardContent>
                            <Typography variant="h6" gutterBottom>
                              {policy.name}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" gutterBottom>
                              {policy.description}
                            </Typography>
                            <Typography variant="caption" display="block" gutterBottom>
                              Type: {policy.projectType} | Version: {policy.version}
                            </Typography>
                            <Typography variant="caption" display="block" gutterBottom>
                              Workflows: {policy.workflows?.length || 0}
                            </Typography>
                            <Box sx={{ mt: 2 }}>
                              <Button
                                size="small"
                                variant="outlined"
                                color="primary"
                                onClick={() => startEditPolicy(policy)}
                                sx={{ mr: 1 }}
                              >
                                ✏️ Edit
                              </Button>
                              <Button
                                size="small"
                                variant="outlined"
                                color="error"
                                onClick={() => deletePolicy(policy.id)}
                              >
                                🗑️ Delete
                              </Button>
                            </Box>
                          </CardContent>
                        </Card>
                      </Grid>
                    ))}
                  </Grid>
                </Box>
              )}

              {/* Create Policy Dialog */}
              {showCreatePolicy && (
                <Box sx={{ mb: 3, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                  <Typography variant="h6" gutterBottom>
                    ➕ Create New Policy
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Policy Name"
                        value={newPolicy.name}
                        onChange={(e) => setNewPolicy({...newPolicy, name: e.target.value})}
                        size="small"
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Project Type"
                        value={newPolicy.projectType}
                        onChange={(e) => setNewPolicy({...newPolicy, projectType: e.target.value})}
                        size="small"
                        placeholder="e.g., web-app, microservice, e-commerce"
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Description"
                        value={newPolicy.description}
                        onChange={(e) => setNewPolicy({...newPolicy, description: e.target.value})}
                        multiline
                        rows={2}
                        size="small"
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" gutterBottom>
                        Workflows (JSON format):
                      </Typography>
                      <TextField
                        fullWidth
                        multiline
                        rows={4}
                        value={JSON.stringify(newPolicy.workflows, null, 2)}
                        onChange={(e) => {
                          try {
                            const workflows = JSON.parse(e.target.value);
                            setNewPolicy({...newPolicy, workflows});
                          } catch (err) {
                            // Invalid JSON, keep the text but don't update state
                          }
                        }}
                        placeholder={`[
  {
    "category": "dev-workflow-on-project",
    "templateName": "dev-template",
    "required": true,
    "autoCreate": true,
    "roles": ["dev", "dev-lead"]
  }
]`}
                        size="small"
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Button 
                        variant="contained" 
                        color="success"
                        onClick={createPolicy}
                        disabled={loading || !newPolicy.name || !newPolicy.projectType}
                        sx={{ mr: 1 }}
                      >
                        ✅ Create Policy
                      </Button>
                      <Button 
                        variant="outlined"
                        onClick={() => {
                          setShowCreatePolicy(false);
                          setNewPolicy({ name: '', description: '', projectType: '', workflows: [] });
                        }}
                      >
                        ❌ Cancel
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              )}

              {/* Edit Policy Dialog */}
              {showEditPolicy && editingPolicy && (
                <Box sx={{ mb: 3, p: 2, border: '1px solid', borderColor: 'warning.main', borderRadius: 1 }}>
                  <Typography variant="h6" gutterBottom>
                    ✏️ Edit Policy: {editingPolicy.name}
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Policy Name"
                        value={editingPolicy.name}
                        onChange={(e) => setEditingPolicy({...editingPolicy, name: e.target.value})}
                        size="small"
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Project Type"
                        value={editingPolicy.projectType}
                        onChange={(e) => setEditingPolicy({...editingPolicy, projectType: e.target.value})}
                        size="small"
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Description"
                        value={editingPolicy.description}
                        onChange={(e) => setEditingPolicy({...editingPolicy, description: e.target.value})}
                        multiline
                        rows={2}
                        size="small"
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" gutterBottom>
                        Workflows (JSON format):
                      </Typography>
                      <TextField
                        fullWidth
                        multiline
                        rows={4}
                        value={JSON.stringify(editingPolicy.workflows, null, 2)}
                        onChange={(e) => {
                          try {
                            const workflows = JSON.parse(e.target.value);
                            setEditingPolicy({...editingPolicy, workflows});
                          } catch (err) {
                            // Invalid JSON, keep the text but don't update state
                          }
                        }}
                        size="small"
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Button 
                        variant="contained" 
                        color="warning"
                        onClick={updatePolicy}
                        disabled={loading || !editingPolicy.name || !editingPolicy.projectType}
                        sx={{ mr: 1 }}
                      >
                        💾 Update Policy
                      </Button>
                      <Button 
                        variant="outlined"
                        onClick={() => {
                          setShowEditPolicy(false);
                          setEditingPolicy(null);
                        }}
                      >
                        ❌ Cancel
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

export default AdvancedTab; 