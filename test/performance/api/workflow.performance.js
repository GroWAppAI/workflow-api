import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

// Test configuration
export const options = {
  stages: [
    { duration: '1m', target: 5 },   // Ramp up to 5 users
    { duration: '3m', target: 5 },   // Stay at 5 users
    { duration: '1m', target: 10 },  // Ramp up to 10 users
    { duration: '3m', target: 10 },  // Stay at 10 users
    { duration: '1m', target: 0 },   // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95% of requests must complete below 1000ms
    http_req_failed: ['rate<0.1'],     // Error rate must be below 10%
    errors: ['rate<0.1'],              // Custom error rate must be below 10%
  },
};

// Test data
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const TEST_USER = {
  username: 'testuser',
  password: 'password'
};

// Helper function to get auth token
function getAuthToken() {
  const loginPayload = JSON.stringify(TEST_USER);
  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const response = http.post(`${BASE_URL}/auth/login`, loginPayload, params);
  
  if (response.status === 200) {
    const body = JSON.parse(response.body);
    return body.token;
  }
  
  return null;
}

// Helper function to create test workflow
function createTestWorkflow(token, workflowName) {
  const workflowData = {
    name: workflowName,
    description: `Performance test workflow: ${workflowName}`,
    steps: [
      {
        name: 'Test Step 1',
        type: 'action',
        config: { action: 'test_action' }
      },
      {
        name: 'Test Step 2',
        type: 'condition',
        config: { condition: 'data.valid' }
      }
    ]
  };

  const response = http.post(`${BASE_URL}/workflows`, JSON.stringify(workflowData), {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  if (response.status === 201) {
    const body = JSON.parse(response.body);
    return body.id;
  }

  return null;
}

// Main test scenarios
export default function () {
  const token = getAuthToken();
  
  if (!token) {
    console.error('Failed to get auth token');
    return;
  }

  // Test 1: Get all workflows
  const listResponse = http.get(`${BASE_URL}/workflows`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  check(listResponse, {
    'list workflows status is 200': (r) => r.status === 200,
    'list workflows response time < 500ms': (r) => r.timings.duration < 500,
    'list workflows returns array': (r) => {
      try {
        const body = JSON.parse(r.body);
        return Array.isArray(body);
      } catch (e) {
        return false;
      }
    },
  });

  // Test 2: Create workflow
  const workflowName = `PerfTest_${Date.now()}`;
  const createWorkflowData = {
    name: workflowName,
    description: 'Performance test workflow',
    steps: [
      {
        name: 'Performance Step',
        type: 'action',
        config: { action: 'perf_test' }
      }
    ]
  };

  const createResponse = http.post(`${BASE_URL}/workflows`, JSON.stringify(createWorkflowData), {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  check(createResponse, {
    'create workflow status is 201': (r) => r.status === 201,
    'create workflow response time < 800ms': (r) => r.timings.duration < 800,
    'create workflow returns id': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.id && body.name === workflowName;
      } catch (e) {
        return false;
      }
    },
  });

  let workflowId = null;
  if (createResponse.status === 201) {
    const body = JSON.parse(createResponse.body);
    workflowId = body.id;
  }

  // Test 3: Get specific workflow
  if (workflowId) {
    const getResponse = http.get(`${BASE_URL}/workflows/${workflowId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    check(getResponse, {
      'get workflow status is 200': (r) => r.status === 200,
      'get workflow response time < 400ms': (r) => r.timings.duration < 400,
      'get workflow returns correct data': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.id === workflowId && body.name === workflowName;
        } catch (e) {
          return false;
        }
      },
    });
  }

  // Test 4: Update workflow
  if (workflowId) {
    const updateData = {
      name: `${workflowName}_Updated`,
      description: 'Updated performance test workflow'
    };

    const updateResponse = http.put(`${BASE_URL}/workflows/${workflowId}`, JSON.stringify(updateData), {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    check(updateResponse, {
      'update workflow status is 200': (r) => r.status === 200,
      'update workflow response time < 600ms': (r) => r.timings.duration < 600,
      'update workflow returns updated data': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.id === workflowId && body.name === `${workflowName}_Updated`;
        } catch (e) {
          return false;
        }
      },
    });
  }

  // Test 5: Execute workflow
  if (workflowId) {
    const executionData = {
      input: { test: 'performance_data' },
      parameters: { timeout: 30 }
    };

    const executeResponse = http.post(`${BASE_URL}/workflows/${workflowId}/execute`, JSON.stringify(executionData), {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    check(executeResponse, {
      'execute workflow status is 200': (r) => r.status === 200,
      'execute workflow response time < 1000ms': (r) => r.timings.duration < 1000,
      'execute workflow returns execution id': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.executionId && body.workflowId === workflowId;
        } catch (e) {
          return false;
        }
      },
    });

    // Test 6: Get execution status
    if (executeResponse.status === 200) {
      const body = JSON.parse(executeResponse.body);
      const executionId = body.executionId;

      // Wait a bit for execution to start
      sleep(1);

      const statusResponse = http.get(`${BASE_URL}/workflows/executions/${executionId}/status`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      check(statusResponse, {
        'get execution status is 200': (r) => r.status === 200,
        'get execution status response time < 300ms': (r) => r.timings.duration < 300,
        'get execution status returns valid data': (r) => {
          try {
            const body = JSON.parse(r.body);
            return body.executionId === executionId && body.status;
          } catch (e) {
            return false;
          }
        },
      });
    }
  }

  // Test 7: Delete workflow
  if (workflowId) {
    const deleteResponse = http.del(`${BASE_URL}/workflows/${workflowId}`, null, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    check(deleteResponse, {
      'delete workflow status is 200': (r) => r.status === 200,
      'delete workflow response time < 400ms': (r) => r.timings.duration < 400,
      'delete workflow returns success': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.success === true;
        } catch (e) {
          return false;
        }
      },
    });
  }

  // Test 8: Bulk operations
  const bulkWorkflowIds = [];
  
  // Create multiple workflows for bulk testing
  for (let i = 0; i < 3; i++) {
    const bulkWorkflowName = `BulkTest_${Date.now()}_${i}`;
    const bulkWorkflowData = {
      name: bulkWorkflowName,
      description: `Bulk test workflow ${i}`,
      steps: [
        {
          name: `Bulk Step ${i}`,
          type: 'action',
          config: { action: 'bulk_test' }
        }
      ]
    };

    const bulkCreateResponse = http.post(`${BASE_URL}/workflows`, JSON.stringify(bulkWorkflowData), {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    if (bulkCreateResponse.status === 201) {
      const body = JSON.parse(bulkCreateResponse.body);
      bulkWorkflowIds.push(body.id);
    }
  }

  // Test 9: Concurrent workflow operations
  if (bulkWorkflowIds.length > 0) {
    const concurrentPromises = bulkWorkflowIds.map(id => 
      http.get(`${BASE_URL}/workflows/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })
    );

    const concurrentResponses = concurrentPromises;
    
    check(concurrentResponses[0], {
      'concurrent operations work': (r) => r.status === 200,
      'concurrent operations response time < 500ms': (r) => r.timings.duration < 500,
    });

    // Clean up bulk workflows
    bulkWorkflowIds.forEach(id => {
      http.del(`${BASE_URL}/workflows/${id}`, null, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
    });
  }

  // Test 10: Error handling - non-existent workflow
  const nonExistentResponse = http.get(`${BASE_URL}/workflows/non-existent-id`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  check(nonExistentResponse, {
    'non-existent workflow status is 404': (r) => r.status === 404,
    'non-existent workflow response time < 300ms': (r) => r.timings.duration < 300,
  });

  // Test 11: Error handling - invalid workflow data
  const invalidWorkflowData = {
    name: '',
    description: '',
    steps: []
  };

  const invalidCreateResponse = http.post(`${BASE_URL}/workflows`, JSON.stringify(invalidWorkflowData), {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  check(invalidCreateResponse, {
    'invalid workflow data status is 400': (r) => r.status === 400,
    'invalid workflow data response time < 500ms': (r) => r.timings.duration < 500,
  });

  // Test 12: Unauthorized access
  const unauthorizedResponse = http.get(`${BASE_URL}/workflows`);

  check(unauthorizedResponse, {
    'unauthorized access status is 401': (r) => r.status === 401,
    'unauthorized access response time < 200ms': (r) => r.timings.duration < 200,
  });

  // Sleep between iterations
  sleep(2);
}

// Setup function (runs once at the beginning)
export function setup() {
  console.log('Starting workflow performance test...');
  console.log(`Base URL: ${BASE_URL}`);
  
  // Verify the service is running
  const healthCheck = http.get(`${BASE_URL}/health`);
  if (healthCheck.status !== 200) {
    throw new Error(`Service is not running at ${BASE_URL}`);
  }
  
  console.log('Service is running, starting workflow performance test...');
}

// Teardown function (runs once at the end)
export function teardown(data) {
  console.log('Workflow performance test completed.');
}

// Handle errors
export function handleSummary(data) {
  return {
    'workflow-performance-test.json': JSON.stringify(data),
    stdout: `
      Workflow Performance Test Results:
      =================================
      Total Requests: ${data.metrics.http_reqs.values.count}
      Failed Requests: ${data.metrics.http_req_failed.values.rate * 100}%
      Average Response Time: ${data.metrics.http_req_duration.values.avg}ms
      P95 Response Time: ${data.metrics.http_req_duration.values['p(95)']}ms
      P99 Response Time: ${data.metrics.http_req_duration.values['p(99)']}ms
      Requests per Second: ${data.metrics.http_reqs.values.rate}
    `,
  };
} 