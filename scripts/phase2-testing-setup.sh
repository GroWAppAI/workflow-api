#!/bin/bash

# Phase 2: Comprehensive Testing Suite Setup
# This script sets up all testing frameworks and creates test structure

set -e

echo "🧪 Starting Phase 2: Comprehensive Testing Suite Setup"
echo "====================================================="

echo "📦 Installing testing dependencies..."

# Install testing dependencies
npm install --save-dev \
  @types/jest \
  @types/supertest \
  supertest \
  @nestjs/testing \
  jest-extended \
  ts-jest \
  k6 \
  playwright \
  @playwright/test \
  @types/node \
  cross-env

echo "  ✅ Installed testing dependencies"

echo "⚙️  Configuring Jest..."

# Create Jest configuration
cat > jest.config.js << 'EOF'
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/test'],
  testMatch: [
    '**/__tests__/**/*.ts',
    '**/?(*.)+(spec|test).ts'
  ],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/main.ts',
    '!src/index.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testTimeout: 10000,
};
EOF

# Create Jest E2E configuration
cat > test/jest-e2e.json << 'EOF'
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": ".",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": {
    "^.+\\.(t|j)s$": "ts-jest"
  },
  "moduleNameMapping": {
    "^@/(.*)$": "<rootDir>/../src/$1"
  }
}
EOF

# Create test setup file
cat > test/setup.ts << 'EOF'
import 'jest-extended';

// Global test setup
beforeAll(async () => {
  // Setup test database, etc.
});

afterAll(async () => {
  // Cleanup test database, etc.
});

// Global test utilities
global.testUtils = {
  createTestUser: () => ({
    id: 'test-user-id',
    username: 'testuser',
    email: 'test@example.com',
    roles: ['user']
  }),
  createTestWorkflow: () => ({
    id: 'test-workflow-id',
    name: 'Test Workflow',
    description: 'Test workflow description',
    steps: []
  })
};
EOF

echo "  ✅ Created Jest configuration"

echo "📁 Creating test structure..."

# Create test directories and files
mkdir -p test/{unit,integration,e2e,performance}

# Unit test structure
mkdir -p test/unit/{controllers,services,commands,utils}
mkdir -p test/unit/controllers/{auth,workflow,policy,role,device-type,monitoring}
mkdir -p test/unit/services/{auth,workflow,policy,role,device-type,monitoring}
mkdir -p test/unit/commands/{auth,workflow,policy,config,health}
mkdir -p test/unit/utils/{output,error-handler,validation}

# Integration test structure
mkdir -p test/integration/{api,cli,database}
mkdir -p test/integration/api/{auth,workflow,policy,role,device-type,monitoring}
mkdir -p test/integration/cli/{auth,workflow,policy,config,health}
mkdir -p test/integration/database/{entities,relationships,transactions}

# E2E test structure
mkdir -p test/e2e/{workflows,authentication,policy-management,role-management}
mkdir -p test/e2e/cli/{workflows,authentication,configuration}

# Performance test structure
mkdir -p test/performance/{api,cli,database}

echo "  ✅ Created test directory structure"

echo "📝 Creating test templates..."

# Create unit test templates
cat > test/unit/controllers/auth/auth.controller.spec.ts << 'EOF'
import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../../../../src/auth/auth.controller';
import { AuthService } from '../../../../src/auth/auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn(),
            validateToken: jest.fn(),
            logout: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should return auth token on successful login', async () => {
      const loginDto = { username: 'testuser', password: 'password' };
      const expectedResult = { token: 'jwt-token', user: { id: 1, username: 'testuser' } };

      jest.spyOn(service, 'login').mockResolvedValue(expectedResult);

      const result = await controller.login(loginDto);

      expect(result).toEqual(expectedResult);
      expect(service.login).toHaveBeenCalledWith(loginDto);
    });

    it('should throw error on invalid credentials', async () => {
      const loginDto = { username: 'testuser', password: 'wrong' };

      jest.spyOn(service, 'login').mockRejectedValue(new Error('Invalid credentials'));

      await expect(controller.login(loginDto)).rejects.toThrow('Invalid credentials');
    });
  });
});
EOF

cat > test/unit/services/auth/auth.service.spec.ts << 'EOF'
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../../../../src/auth/auth.service';
import { JwtService } from '@nestjs/jwt';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: JwtService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
            verify: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should return token for valid credentials', async () => {
      const credentials = { username: 'testuser', password: 'password' };
      const mockToken = 'jwt-token';

      jest.spyOn(jwtService, 'sign').mockReturnValue(mockToken);

      const result = await service.login(credentials);

      expect(result).toHaveProperty('token');
      expect(result.token).toBe(mockToken);
    });
  });
});
EOF

cat > test/unit/commands/auth/auth.command.spec.ts << 'EOF'
import { AuthCommand } from '../../../../src/commands/auth/auth.command';
import { AuthService } from '../../../../src/auth/auth.service';

describe('AuthCommand', () => {
  let command: AuthCommand;
  let authService: AuthService;

  beforeEach(() => {
    authService = {
      login: jest.fn(),
      validateToken: jest.fn(),
      logout: jest.fn(),
    } as any;

    command = new AuthCommand(authService);
  });

  it('should be defined', () => {
    expect(command).toBeDefined();
  });

  describe('login', () => {
    it('should call auth service login method', async () => {
      const username = 'testuser';
      const password = 'password';

      await command.login(username, password);

      expect(authService.login).toHaveBeenCalledWith({ username, password });
    });
  });
});
EOF

echo "  ✅ Created unit test templates"

# Create integration test templates
cat > test/integration/api/auth/auth.integration.spec.ts << 'EOF'
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../../../src/app.module';

describe('Auth Integration (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('/auth/login (POST)', () => {
    it('should authenticate user with valid credentials', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: 'testuser', password: 'password' })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('token');
          expect(res.body).toHaveProperty('user');
        });
    });

    it('should reject invalid credentials', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: 'testuser', password: 'wrong' })
        .expect(401);
    });
  });
});
EOF

echo "  ✅ Created integration test templates"

# Create E2E test templates
cat > test/e2e/workflows/workflow.e2e.spec.ts << 'EOF'
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../../src/app.module';

describe('Workflow E2E Tests', () => {
  let app: INestApplication;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Login to get auth token
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'testuser', password: 'password' });

    authToken = loginResponse.body.token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Complete Workflow Lifecycle', () => {
    it('should create, execute, and monitor a workflow', async () => {
      // Create workflow
      const createResponse = await request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Workflow',
          description: 'E2E test workflow',
          steps: [
            { name: 'Step 1', type: 'action', config: { action: 'test' } }
          ]
        });

      expect(createResponse.status).toBe(201);
      const workflowId = createResponse.body.id;

      // Execute workflow
      const executeResponse = await request(app.getHttpServer())
        .post(`/workflows/${workflowId}/execute`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(executeResponse.status).toBe(200);

      // Monitor execution
      const monitorResponse = await request(app.getHttpServer())
        .get(`/workflows/${workflowId}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(monitorResponse.status).toBe(200);
    });
  });
});
EOF

echo "  ✅ Created E2E test templates"

# Create K6 performance test templates
cat > test/performance/api/auth.performance.js << 'EOF'
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 10 }, // Ramp up
    { duration: '5m', target: 10 }, // Stay at 10 users
    { duration: '2m', target: 0 },  // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests must complete below 500ms
    http_req_failed: ['rate<0.1'],    // Error rate must be below 10%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

export default function () {
  const loginPayload = JSON.stringify({
    username: 'testuser',
    password: 'password',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const loginResponse = http.post(`${BASE_URL}/auth/login`, loginPayload, params);

  check(loginResponse, {
    'login status is 200': (r) => r.status === 200,
    'login response time < 200ms': (r) => r.timings.duration < 200,
  });

  sleep(1);
}
EOF

cat > test/performance/api/workflow.performance.js << 'EOF'
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 5 },
    { duration: '3m', target: 5 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'],
    http_req_failed: ['rate<0.05'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
let authToken = '';

export function setup() {
  // Login to get auth token
  const loginPayload = JSON.stringify({
    username: 'testuser',
    password: 'password',
  });

  const loginResponse = http.post(`${BASE_URL}/auth/login`, loginPayload, {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginResponse.status === 200) {
    authToken = JSON.parse(loginResponse.body).token;
  }

  return { authToken };
}

export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${data.authToken}`,
  };

  // Test workflow creation
  const createPayload = JSON.stringify({
    name: `Workflow ${Date.now()}`,
    description: 'Performance test workflow',
    steps: [{ name: 'Test Step', type: 'action' }],
  });

  const createResponse = http.post(`${BASE_URL}/workflows`, createPayload, { headers });

  check(createResponse, {
    'workflow creation status is 201': (r) => r.status === 201,
    'workflow creation time < 500ms': (r) => r.timings.duration < 500,
  });

  if (createResponse.status === 201) {
    const workflowId = JSON.parse(createResponse.body).id;

    // Test workflow retrieval
    const getResponse = http.get(`${BASE_URL}/workflows/${workflowId}`, { headers });

    check(getResponse, {
      'workflow retrieval status is 200': (r) => r.status === 200,
      'workflow retrieval time < 200ms': (r) => r.timings.duration < 200,
    });
  }

  sleep(1);
}
EOF

echo "  ✅ Created K6 performance test templates"

echo "📋 Creating test scripts..."

# Create test scripts
cat > scripts/testing/run-unit-tests.sh << 'EOF'
#!/bin/bash

echo "🧪 Running Unit Tests..."
npm run test:unit

if [ $? -eq 0 ]; then
    echo "✅ Unit tests passed"
else
    echo "❌ Unit tests failed"
    exit 1
fi
EOF

cat > scripts/testing/run-integration-tests.sh << 'EOF'
#!/bin/bash

echo "🔗 Running Integration Tests..."
npm run test:integration

if [ $? -eq 0 ]; then
    echo "✅ Integration tests passed"
else
    echo "❌ Integration tests failed"
    exit 1
fi
EOF

cat > scripts/testing/run-e2e-tests.sh << 'EOF'
#!/bin/bash

echo "🌐 Running E2E Tests..."
npm run test:e2e

if [ $? -eq 0 ]; then
    echo "✅ E2E tests passed"
else
    echo "❌ E2E tests failed"
    exit 1
fi
EOF

cat > scripts/testing/run-performance-tests.sh << 'EOF'
#!/bin/bash

echo "⚡ Running Performance Tests..."

# Check if k6 is installed
if ! command -v k6 &> /dev/null; then
    echo "❌ k6 is not installed. Please install k6 first."
    echo "Installation: https://k6.io/docs/getting-started/installation/"
    exit 1
fi

# Run auth performance test
echo "🔐 Testing Auth Performance..."
k6 run test/performance/api/auth.performance.js

# Run workflow performance test
echo "⚙️  Testing Workflow Performance..."
k6 run test/performance/api/workflow.performance.js

echo "✅ Performance tests completed"
EOF

cat > scripts/testing/run-all-tests.sh << 'EOF'
#!/bin/bash

echo "🚀 Running All Tests..."
echo "======================="

# Run unit tests
echo "1️⃣  Running Unit Tests..."
npm run test:unit
if [ $? -ne 0 ]; then
    echo "❌ Unit tests failed"
    exit 1
fi

# Run integration tests
echo "2️⃣  Running Integration Tests..."
npm run test:integration
if [ $? -ne 0 ]; then
    echo "❌ Integration tests failed"
    exit 1
fi

# Run E2E tests
echo "3️⃣  Running E2E Tests..."
npm run test:e2e
if [ $? -ne 0 ]; then
    echo "❌ E2E tests failed"
    exit 1
fi

# Run performance tests
echo "4️⃣  Running Performance Tests..."
./scripts/testing/run-performance-tests.sh
if [ $? -ne 0 ]; then
    echo "❌ Performance tests failed"
    exit 1
fi

echo "✅ All tests passed!"
EOF

chmod +x scripts/testing/*.sh

echo "  ✅ Created test scripts"

echo "📊 Updating package.json with test scripts..."

# Add test scripts to package.json
node -e "
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

pkg.scripts = {
  ...pkg.scripts,
  'test:unit': 'jest --testPathPattern=unit',
  'test:integration': 'jest --testPathPattern=integration',
  'test:e2e': 'jest --config ./test/jest-e2e.json',
  'test:performance': './scripts/testing/run-performance-tests.sh',
  'test:all': './scripts/testing/run-all-tests.sh',
  'test:coverage': 'jest --coverage',
  'test:watch': 'jest --watch',
  'test:debug': 'node --inspect-brk ./node_modules/.bin/jest --runInBand'
};

fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
"

echo "  ✅ Updated package.json"

echo "📊 Phase 2 Summary:"
echo "  📦 Installed testing dependencies"
echo "  ⚙️  Configured Jest"
echo "  📁 Created test structure"
echo "  📝 Created test templates"
echo "  📋 Created test scripts"
echo "  📊 Updated package.json"

echo ""
echo "✅ Phase 2 Complete!"
echo "Next: Run Phase 3 documentation setup"
echo ""
echo "To run tests:"
echo "  npm run test:unit      # Unit tests"
echo "  npm run test:integration # Integration tests"
echo "  npm run test:e2e       # E2E tests"
echo "  npm run test:performance # Performance tests"
echo "  npm run test:all       # All tests" 