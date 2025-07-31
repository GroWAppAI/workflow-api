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
  Accordion,
  AccordionSummary,
  AccordionDetails
} from '@mui/material';
import { 
  Send, 
  ThumbUp, 
  ThumbDown, 
  List, 
  ExpandMore
} from '@mui/icons-material';
import ReactJson from '@microlink/react-json-view';
import { api } from '../api/client';

function ApprovalTab({ onNotification }) {
  const [loading, setLoading] = useState(false);
  const [approvalRequest, setApprovalRequest] = useState({
    workflowInstanceId: '',
    stageId: 'approval-stage-1',
    requestedBy: 'user@example.com',
    requestData: {
      amount: 5000,
      description: 'Equipment purchase request',
      category: 'IT Equipment'
    },
    approvers: ['manager@example.com', 'finance@example.com'],
    metadata: {
      priority: 'high',
      deadline: '2024-02-01'
    }
  });
  const [approvalDecision, setApprovalDecision] = useState({
    approvalId: '',
    decision: 'approved',
    comments: 'Approved for purchase',
    decidedBy: 'manager@example.com'
  });
  const [mapId, setMapId] = useState('');
  const [approvalResult, setApprovalResult] = useState(null);
  const [decisionResult, setDecisionResult] = useState(null);
  const [pendingApprovals, setPendingApprovals] = useState(null);

  const createApprovalRequest = async () => {
    if (!approvalRequest.workflowInstanceId) {
      onNotification('Please enter a workflow instance ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.createApprovalRequest(approvalRequest);
      setApprovalResult(response.data);
      onNotification('Approval request created successfully!', 'success');
    } catch (error) {
      onNotification(`Approval request failed: ${error.message}`, 'error');
      setApprovalResult(null);
    } finally {
      setLoading(false);
    }
  };

  const submitApprovalDecision = async () => {
    if (!approvalDecision.approvalId) {
      onNotification('Please enter an approval ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.submitApprovalDecision(approvalDecision);
      setDecisionResult(response.data);
      onNotification('Approval decision submitted successfully!', 'success');
    } catch (error) {
      onNotification(`Decision submission failed: ${error.message}`, 'error');
      setDecisionResult(null);
    } finally {
      setLoading(false);
    }
  };

  const listPendingApprovals = async () => {
    if (!mapId) {
      onNotification('Please enter a mapping ID', 'warning');
      return;
    }

    setLoading(true);
    try {
      const response = await api.listPendingApprovals(mapId);
      setPendingApprovals(response.data);
      onNotification('Pending approvals retrieved!', 'success');
    } catch (error) {
      onNotification(`List failed: ${error.message}`, 'error');
      setPendingApprovals(null);
    } finally {
      setLoading(false);
    }
  };

  const handleApprovalRequestChange = (field, value) => {
    if (field.startsWith('requestData.')) {
      const requestField = field.replace('requestData.', '');
      setApprovalRequest(prev => ({
        ...prev,
        requestData: {
          ...prev.requestData,
          [requestField]: value
        }
      }));
    } else if (field.startsWith('metadata.')) {
      const metaField = field.replace('metadata.', '');
      setApprovalRequest(prev => ({
        ...prev,
        metadata: {
          ...prev.metadata,
          [metaField]: value
        }
      }));
    } else {
      setApprovalRequest(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleDecisionChange = (field, value) => {
    setApprovalDecision(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        Approval Flow Management
      </Typography>

      <Grid container spacing={3}>
        {/* Create Approval Request */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Create Approval Request
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Workflow Instance ID"
                    value={approvalRequest.workflowInstanceId}
                    onChange={(e) => handleApprovalRequestChange('workflowInstanceId', e.target.value)}
                    placeholder="Enter workflow instance ID"
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Stage ID"
                    value={approvalRequest.stageId}
                    onChange={(e) => handleApprovalRequestChange('stageId', e.target.value)}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Requested By"
                    value={approvalRequest.requestedBy}
                    onChange={(e) => handleApprovalRequestChange('requestedBy', e.target.value)}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Amount"
                    type="number"
                    value={approvalRequest.requestData.amount}
                    onChange={(e) => handleApprovalRequestChange('requestData.amount', parseInt(e.target.value))}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Category"
                    value={approvalRequest.requestData.category}
                    onChange={(e) => handleApprovalRequestChange('requestData.category', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    value={approvalRequest.requestData.description}
                    onChange={(e) => handleApprovalRequestChange('requestData.description', e.target.value)}
                    multiline
                    rows={2}
                  />
                </Grid>
              </Grid>

              <Button
                variant="contained"
                onClick={createApprovalRequest}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <Send />}
                sx={{ mt: 3 }}
                fullWidth
              >
                Create Approval Request
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Submit Approval Decision */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Submit Approval Decision
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Approval ID"
                    value={approvalDecision.approvalId}
                    onChange={(e) => handleDecisionChange('approvalId', e.target.value)}
                    placeholder="Enter approval ID"
                  />
                </Grid>
                <Grid item xs={6}>
                  <FormControl fullWidth>
                    <InputLabel>Decision</InputLabel>
                    <Select
                      value={approvalDecision.decision}
                      onChange={(e) => handleDecisionChange('decision', e.target.value)}
                    >
                      <MenuItem value="approved">Approved</MenuItem>
                      <MenuItem value="rejected">Rejected</MenuItem>
                      <MenuItem value="pending">Pending</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Decided By"
                    value={approvalDecision.decidedBy}
                    onChange={(e) => handleDecisionChange('decidedBy', e.target.value)}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Comments"
                    value={approvalDecision.comments}
                    onChange={(e) => handleDecisionChange('comments', e.target.value)}
                    multiline
                    rows={3}
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 3, display: 'flex', gap: 1 }}>
                <Button
                  variant="contained"
                  color="success"
                  onClick={() => {
                    handleDecisionChange('decision', 'approved');
                    submitApprovalDecision();
                  }}
                  disabled={loading || !approvalDecision.approvalId}
                  startIcon={loading ? <CircularProgress size={20} /> : <ThumbUp />}
                  sx={{ flex: 1 }}
                >
                  Approve
                </Button>
                <Button
                  variant="contained"
                  color="error"
                  onClick={() => {
                    handleDecisionChange('decision', 'rejected');
                    submitApprovalDecision();
                  }}
                  disabled={loading || !approvalDecision.approvalId}
                  startIcon={loading ? <CircularProgress size={20} /> : <ThumbDown />}
                  sx={{ flex: 1 }}
                >
                  Reject
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* List Pending Approvals */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                List Pending Approvals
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
                onClick={listPendingApprovals}
                disabled={loading || !mapId}
                startIcon={loading ? <CircularProgress size={20} /> : <List />}
                fullWidth
              >
                List Pending Approvals
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Results Display */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Approval Results
              </Typography>

              {approvalResult && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Approval Request Created (ID: {approvalResult.id})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={approvalResult}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {decisionResult && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Decision Submitted (Status: {decisionResult.status})
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={decisionResult}
                      theme="rjv-default"
                      collapsed={1}
                      displayDataTypes={false}
                      displayObjectSize={false}
                      enableClipboard={false}
                    />
                  </AccordionDetails>
                </Accordion>
              )}

              {pendingApprovals && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography>
                      Pending Approvals ({pendingApprovals.length} items)
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <ReactJson
                      src={pendingApprovals}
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

export default ApprovalTab; 