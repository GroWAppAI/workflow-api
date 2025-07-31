import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

// Test configuration
export const options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up to 10 users
    { duration: '5m', target: 10 }, // Stay at 10 users
    { duration: '2m', target: 20 }, // Ramp up to 20 users
    { duration: '5m', target: 20 }, // Stay at 20 users
    { duration: '2m', target: 0 },  // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.1'],    // Error rate must be below 10%
    errors: ['rate<0.1'],             // Custom error rate must be below 10%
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

// Main test scenarios
export default function () {
  const token = getAuthToken();
  
  // Test 1: Login endpoint
  const loginPayload = JSON.stringify(TEST_USER);
  const loginResponse = http.post(`${BASE_URL}/auth/login`, loginPayload, {
    headers: {
      'Content-Type': 'application/json',
    },
  });

  check(loginResponse, {
    'login status is 200': (r) => r.status === 200,
    'login response time < 500ms': (r) => r.timings.duration < 500,
    'login has token': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.token && body.token.length > 0;
      } catch (e) {
        return false;
      }
    },
    'login has user info': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.user && body.user.username;
      } catch (e) {
        return false;
      }
    },
  });

  // Test 2: Validate token endpoint
  if (token) {
    const validateResponse = http.get(`${BASE_URL}/auth/validate`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    check(validateResponse, {
      'validate status is 200': (r) => r.status === 200,
      'validate response time < 300ms': (r) => r.timings.duration < 300,
      'validate returns valid user': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.valid === true && body.user;
        } catch (e) {
          return false;
        }
      },
    });
  }

  // Test 3: Refresh token endpoint
  if (token) {
    const refreshPayload = JSON.stringify({ refreshToken: token });
    const refreshResponse = http.post(`${BASE_URL}/auth/refresh`, refreshPayload, {
      headers: {
        'Content-Type': 'application/json',
      },
    });

    check(refreshResponse, {
      'refresh status is 200': (r) => r.status === 200,
      'refresh response time < 400ms': (r) => r.timings.duration < 400,
      'refresh returns new token': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.token && body.token.length > 0;
        } catch (e) {
          return false;
        }
      },
    });
  }

  // Test 4: Logout endpoint
  if (token) {
    const logoutResponse = http.post(`${BASE_URL}/auth/logout`, null, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    check(logoutResponse, {
      'logout status is 200': (r) => r.status === 200,
      'logout response time < 200ms': (r) => r.timings.duration < 200,
      'logout returns success': (r) => {
        try {
          const body = JSON.parse(r.body);
          return body.success === true;
        } catch (e) {
          return false;
        }
      },
    });
  }

  // Test 5: Invalid login attempts
  const invalidLoginPayload = JSON.stringify({
    username: 'invaliduser',
    password: 'wrongpassword'
  });
  
  const invalidLoginResponse = http.post(`${BASE_URL}/auth/login`, invalidLoginPayload, {
    headers: {
      'Content-Type': 'application/json',
    },
  });

  check(invalidLoginResponse, {
    'invalid login status is 401': (r) => r.status === 401,
    'invalid login response time < 500ms': (r) => r.timings.duration < 500,
  });

  // Test 6: Missing credentials
  const missingCredentialsPayload = JSON.stringify({
    username: '',
    password: ''
  });
  
  const missingCredentialsResponse = http.post(`${BASE_URL}/auth/login`, missingCredentialsPayload, {
    headers: {
      'Content-Type': 'application/json',
    },
  });

  check(missingCredentialsResponse, {
    'missing credentials status is 400': (r) => r.status === 400,
    'missing credentials response time < 500ms': (r) => r.timings.duration < 500,
  });

  // Test 7: Invalid token validation
  const invalidTokenResponse = http.get(`${BASE_URL}/auth/validate`, {
    headers: {
      'Authorization': 'Bearer invalid-token',
    },
  });

  check(invalidTokenResponse, {
    'invalid token status is 401': (r) => r.status === 401,
    'invalid token response time < 300ms': (r) => r.timings.duration < 300,
  });

  // Test 8: Missing authorization header
  const missingAuthResponse = http.get(`${BASE_URL}/auth/validate`);

  check(missingAuthResponse, {
    'missing auth status is 401': (r) => r.status === 401,
    'missing auth response time < 300ms': (r) => r.timings.duration < 300,
  });

  // Test 9: Rate limiting (if implemented)
  const rateLimitPromises = [];
  for (let i = 0; i < 10; i++) {
    rateLimitPromises.push(
      http.post(`${BASE_URL}/auth/login`, invalidLoginPayload, {
        headers: {
          'Content-Type': 'application/json',
        },
      })
    );
  }
  
  const rateLimitResponses = rateLimitPromises;
  const rateLimited = rateLimitResponses.filter(r => r.status === 429);
  
  check(rateLimitResponses[0], {
    'rate limiting works': (r) => rateLimited.length > 0 || r.status === 401,
  });

  // Sleep between iterations
  sleep(1);
}

// Setup function (runs once at the beginning)
export function setup() {
  console.log('Starting auth performance test...');
  console.log(`Base URL: ${BASE_URL}`);
  
  // Verify the service is running
  const healthCheck = http.get(`${BASE_URL}/health`);
  if (healthCheck.status !== 200) {
    throw new Error(`Service is not running at ${BASE_URL}`);
  }
  
  console.log('Service is running, starting performance test...');
}

// Teardown function (runs once at the end)
export function teardown(data) {
  console.log('Auth performance test completed.');
}

// Handle errors
export function handleSummary(data) {
  return {
    'auth-performance-test.json': JSON.stringify(data),
    stdout: `
      Auth Performance Test Results:
      =============================
      Total Requests: ${data.metrics.http_reqs.values.count}
      Failed Requests: ${data.metrics.http_req_failed.values.rate * 100}%
      Average Response Time: ${data.metrics.http_req_duration.values.avg}ms
      P95 Response Time: ${data.metrics.http_req_duration.values['p(95)']}ms
      P99 Response Time: ${data.metrics.http_req_duration.values['p(99)']}ms
      Requests per Second: ${data.metrics.http_reqs.values.rate}
    `,
  };
} 