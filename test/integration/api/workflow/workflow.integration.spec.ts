import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../../../src/app.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';

describe('Workflow Integration (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: 'localhost',
          port: 5432,
          username: 'postgres',
          password: 'postgres',
          database: 'getapp_workflows_test',
          entities: [__dirname + '/../../../../src/**/*.entity{.ts,.js}'],
          synchronize: true,
          logging: false,
        }),
        AppModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Login to get auth token
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'testuser', password: 'password' });

    authToken = loginResponse.body.token;
  });

  afterEach(async () => {
    await app.close();
  });

  describe('/workflows (POST)', () => {
    it('should create a workflow successfully', () => {
      const createWorkflowDto = {
        name: 'Test Workflow',
        description: 'A test workflow for integration testing',
        steps: [
          { name: 'Step 1', type: 'action', config: { action: 'test' } },
          { name: 'Step 2', type: 'condition', config: { condition: 'data.value > 0' } }
        ]
      };

      return request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createWorkflowDto)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('name', 'Test Workflow');
          expect(res.body).toHaveProperty('description');
          expect(res.body).toHaveProperty('status');
          expect(res.body).toHaveProperty('createdAt');
          expect(res.body).toHaveProperty('updatedAt');
        });
    });

    it('should reject workflow creation without authentication', () => {
      const createWorkflowDto = {
        name: 'Test Workflow',
        description: 'A test workflow',
        steps: []
      };

      return request(app.getHttpServer())
        .post('/workflows')
        .send(createWorkflowDto)
        .expect(401);
    });

    it('should reject workflow creation with invalid data', () => {
      const createWorkflowDto = {
        name: '',
        description: '',
        steps: []
      };

      return request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createWorkflowDto)
        .expect(400);
    });
  });

  describe('/workflows (GET)', () => {
    let workflowId: string;

    beforeEach(async () => {
      // Create a test workflow
      const createResponse = await request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Workflow for List',
          description: 'A test workflow for listing',
          steps: [{ name: 'Step 1', type: 'action', config: { action: 'test' } }]
        });

      workflowId = createResponse.body.id;
    });

    it('should return all workflows', () => {
      return request(app.getHttpServer())
        .get('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);
          expect(res.body[0]).toHaveProperty('id');
          expect(res.body[0]).toHaveProperty('name');
          expect(res.body[0]).toHaveProperty('status');
        });
    });

    it('should reject workflow list without authentication', () => {
      return request(app.getHttpServer())
        .get('/workflows')
        .expect(401);
    });
  });

  describe('/workflows/:id (GET)', () => {
    let workflowId: string;

    beforeEach(async () => {
      // Create a test workflow
      const createResponse = await request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Workflow for Get',
          description: 'A test workflow for getting',
          steps: [{ name: 'Step 1', type: 'action', config: { action: 'test' } }]
        });

      workflowId = createResponse.body.id;
    });

    it('should return a specific workflow', () => {
      return request(app.getHttpServer())
        .get(`/workflows/${workflowId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id', workflowId);
          expect(res.body).toHaveProperty('name');
          expect(res.body).toHaveProperty('description');
          expect(res.body).toHaveProperty('steps');
          expect(Array.isArray(res.body.steps)).toBe(true);
        });
    });

    it('should return 404 for non-existent workflow', () => {
      return request(app.getHttpServer())
        .get('/workflows/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should reject workflow get without authentication', () => {
      return request(app.getHttpServer())
        .get(`/workflows/${workflowId}`)
        .expect(401);
    });
  });

  describe('/workflows/:id (PUT)', () => {
    let workflowId: string;

    beforeEach(async () => {
      // Create a test workflow
      const createResponse = await request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Workflow for Update',
          description: 'A test workflow for updating',
          steps: [{ name: 'Step 1', type: 'action', config: { action: 'test' } }]
        });

      workflowId = createResponse.body.id;
    });

    it('should update a workflow successfully', () => {
      const updateWorkflowDto = {
        name: 'Updated Workflow Name',
        description: 'Updated description'
      };

      return request(app.getHttpServer())
        .put(`/workflows/${workflowId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateWorkflowDto)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id', workflowId);
          expect(res.body).toHaveProperty('name', 'Updated Workflow Name');
          expect(res.body).toHaveProperty('description', 'Updated description');
          expect(res.body).toHaveProperty('updatedAt');
        });
    });

    it('should return 404 for updating non-existent workflow', () => {
      const updateWorkflowDto = {
        name: 'Updated Workflow Name'
      };

      return request(app.getHttpServer())
        .put('/workflows/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateWorkflowDto)
        .expect(404);
    });

    it('should reject workflow update without authentication', () => {
      const updateWorkflowDto = {
        name: 'Updated Workflow Name'
      };

      return request(app.getHttpServer())
        .put(`/workflows/${workflowId}`)
        .send(updateWorkflowDto)
        .expect(401);
    });
  });

  describe('/workflows/:id (DELETE)', () => {
    let workflowId: string;

    beforeEach(async () => {
      // Create a test workflow
      const createResponse = await request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Workflow for Delete',
          description: 'A test workflow for deleting',
          steps: [{ name: 'Step 1', type: 'action', config: { action: 'test' } }]
        });

      workflowId = createResponse.body.id;
    });

    it('should delete a workflow successfully', () => {
      return request(app.getHttpServer())
        .delete(`/workflows/${workflowId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('success', true);
          expect(res.body).toHaveProperty('message');
        });
    });

    it('should return 404 for deleting non-existent workflow', () => {
      return request(app.getHttpServer())
        .delete('/workflows/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should reject workflow deletion without authentication', () => {
      return request(app.getHttpServer())
        .delete(`/workflows/${workflowId}`)
        .expect(401);
    });
  });

  describe('/workflows/:id/execute (POST)', () => {
    let workflowId: string;

    beforeEach(async () => {
      // Create a test workflow
      const createResponse = await request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Workflow for Execution',
          description: 'A test workflow for execution',
          steps: [{ name: 'Step 1', type: 'action', config: { action: 'test' } }]
        });

      workflowId = createResponse.body.id;
    });

    it('should execute a workflow successfully', () => {
      const executionData = {
        input: 'test data',
        parameters: { param1: 'value1' }
      };

      return request(app.getHttpServer())
        .post(`/workflows/${workflowId}/execute`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(executionData)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('executionId');
          expect(res.body).toHaveProperty('workflowId', workflowId);
          expect(res.body).toHaveProperty('status');
          expect(res.body).toHaveProperty('startedAt');
        });
    });

    it('should return 404 for executing non-existent workflow', () => {
      const executionData = { input: 'test data' };

      return request(app.getHttpServer())
        .post('/workflows/non-existent-id/execute')
        .set('Authorization', `Bearer ${authToken}`)
        .send(executionData)
        .expect(404);
    });

    it('should reject workflow execution without authentication', () => {
      const executionData = { input: 'test data' };

      return request(app.getHttpServer())
        .post(`/workflows/${workflowId}/execute`)
        .send(executionData)
        .expect(401);
    });
  });

  describe('/workflows/executions/:executionId/status (GET)', () => {
    let workflowId: string;
    let executionId: string;

    beforeEach(async () => {
      // Create a test workflow
      const createResponse = await request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Workflow for Status',
          description: 'A test workflow for status checking',
          steps: [{ name: 'Step 1', type: 'action', config: { action: 'test' } }]
        });

      workflowId = createResponse.body.id;

      // Execute the workflow
      const executeResponse = await request(app.getHttpServer())
        .post(`/workflows/${workflowId}/execute`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ input: 'test data' });

      executionId = executeResponse.body.executionId;
    });

    it('should return execution status', () => {
      return request(app.getHttpServer())
        .get(`/workflows/executions/${executionId}/status`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('executionId', executionId);
          expect(res.body).toHaveProperty('status');
          expect(res.body).toHaveProperty('progress');
        });
    });

    it('should return 404 for non-existent execution', () => {
      return request(app.getHttpServer())
        .get('/workflows/executions/non-existent-id/status')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should reject status check without authentication', () => {
      return request(app.getHttpServer())
        .get(`/workflows/executions/${executionId}/status`)
        .expect(401);
    });
  });

  describe('Workflow validation', () => {
    it('should reject workflow with invalid step configuration', () => {
      const createWorkflowDto = {
        name: 'Invalid Workflow',
        description: 'A workflow with invalid steps',
        steps: [
          { name: 'Invalid Step', type: 'invalid-type', config: {} }
        ]
      };

      return request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createWorkflowDto)
        .expect(400);
    });

    it('should reject workflow with empty steps', () => {
      const createWorkflowDto = {
        name: 'Empty Workflow',
        description: 'A workflow with no steps',
        steps: []
      };

      return request(app.getHttpServer())
        .post('/workflows')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createWorkflowDto)
        .expect(400);
    });
  });
}); 