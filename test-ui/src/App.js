import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Tab,
  Tabs,
  Paper,
  Alert,
  Snackbar
} from '@mui/material';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import HealthTab from './components/HealthTab';
import WorkflowTab from './components/WorkflowTab';
import ExecutionTab from './components/ExecutionTab';
import ApprovalTab from './components/ApprovalTab';
import AdvancedTab from './components/AdvancedTab';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

function App() {
  const [tabValue, setTabValue] = useState(0);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'info' });

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const showNotification = (message, severity = 'info') => {
    setNotification({ open: true, message, severity });
  };

  const handleCloseNotification = () => {
    setNotification({ ...notification, open: false });
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom align="center" color="primary">
          NestJS API Test UI
        </Typography>
        <Typography variant="h6" component="h2" gutterBottom align="center" color="text.secondary">
          Test your GetApp ⇄ n8n Workflow Orchestrator API
        </Typography>

        {/* Integration Status Banner */}
        <Alert 
          severity="success" 
          sx={{ 
            mt: 2, 
            mb: 2, 
            '& .MuiAlert-message': { width: '100%' }
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
              🎉 Live Integration Active!
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: { xs: 1, sm: 0 } }}>
              <Typography variant="body2">
                🌐 <strong>n8n:</strong> n8n.apps.getapp.sh
              </Typography>
              <Typography variant="body2">
                🔑 <strong>Auth:</strong> JWT Token
              </Typography>
              <Typography variant="body2">
                📊 <strong>API:</strong> v1 Endpoints
              </Typography>
              <Typography variant="body2">
                💾 <strong>DB:</strong> PostgreSQL
              </Typography>
            </Box>
          </Box>
          <Typography variant="body2" sx={{ mt: 1, opacity: 0.8 }}>
            All API calls connect to real systems. Workflow data comes directly from the live n8n instance.
          </Typography>
        </Alert>

        <Paper elevation={3} sx={{ mt: 4 }}>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={handleTabChange} aria-label="API test tabs">
              <Tab label="Health & Status" />
              <Tab label="Workflow Management" />
              <Tab label="Execution" />
              <Tab label="Approval Flow" />
              <Tab label="Advanced Features" />
            </Tabs>
          </Box>

          <TabPanel value={tabValue} index={0}>
            <HealthTab onNotification={showNotification} />
          </TabPanel>
          <TabPanel value={tabValue} index={1}>
            <WorkflowTab onNotification={showNotification} />
          </TabPanel>
          <TabPanel value={tabValue} index={2}>
            <ExecutionTab onNotification={showNotification} />
          </TabPanel>
          <TabPanel value={tabValue} index={3}>
            <ApprovalTab onNotification={showNotification} />
          </TabPanel>
          <TabPanel value={tabValue} index={4}>
            <AdvancedTab onNotification={showNotification} />
          </TabPanel>
        </Paper>

        <Snackbar
          open={notification.open}
          autoHideDuration={6000}
          onClose={handleCloseNotification}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            onClose={handleCloseNotification}
            severity={notification.severity}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      </Container>
    </ThemeProvider>
  );
}

export default App; 