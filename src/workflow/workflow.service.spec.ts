import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BadRequestException, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { WorkflowService } from './workflow.service';
import { N8nService } from './n8n.service';
import { WorkflowTemplate } from './entities/workflow-template.entity';
import { WorkflowMapping } from './entities/workflow-mapping.entity';
import { RunWorkflowRequest, CreateWorkflowRequest } from './dto/requests.dto';
import { AuthContextService } from '../auth/auth-context.service';
import { StructuredLogger } from '../common/logging/logger.service';

describe('WorkflowService', () => {
  let service: WorkflowService;
  let n8nService: N8nService;
  let templateRepo: Repository<WorkflowTemplate>;
  let mappingRepo: Repository<WorkflowMapping>;

  const mockTemplate = {
    id: 'template-123',
    name: 'test-template',
    projectType: 'web-app',
    category: 'approval',
    version: 1,
    active: true,
    templateDef: {
      description: 'Test template',
      stages: []
    },
    createdBy: 'system',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockMapping = {
    id: 'mapping-123',
    projectId: 'test-project',
    category: 'approval',
    templateId: 'template-123',
    templateVersion: 1,
    n8nWorkflowId: 'n8n-workflow-123',
    version: 1,
    status: 'active' as const,
    createdBy: 'test-user',
    createdAt: new Date(),
    lastExecutionId: null,
    lastExecutionAt: null,
    metadata: {},
    updatedAt: new Date(),
    template: mockTemplate,
    toDTO: jest.fn().mockReturnValue({
      id: 'mapping-123',
      projectId: 'test-project',
      category: 'approval',
      templateId: 'template-123',
      templateVersion: 1,
      n8nWorkflowId: 'n8n-workflow-123',
      version: 1,
      status: 'active',
      createdBy: 'test-user',
      createdAt: new Date().toISOString(),
      lastExecutionId: null,
      lastExecutionAt: null,
    })
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WorkflowService,
        {
          provide: N8nService,
          useValue: {
            getHealth: jest.fn(),
            executeWorkflow: jest.fn(),
            createWorkflow: jest.fn(),
            activateWorkflow: jest.fn(),
            getWorkflow: jest.fn(),
            getExecutions: jest.fn(),
            getExecutionStatus: jest.fn(),
            syncWorkflows: jest.fn(),
            listWorkflows: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              switch (key) {
                case 'N8N_URL':
                  return 'https://n8n.apps.getapp.sh';
                case 'DATABASE_URL':
                  return 'postgresql://test';
                default:
                  return undefined;
              }
            }),
          },
        },
        {
          provide: AuthContextService,
          useValue: {
            getCurrentUserId: jest.fn().mockReturnValue('test-user'),
            getCurrentUser: jest.fn().mockReturnValue({
              sub: 'test-user',
              username: 'test-user',
              email: 'test-user@getapp.internal',
              roles: ['user']
            }),
            getCurrentUsername: jest.fn().mockReturnValue('test-user'),
            hasRole: jest.fn().mockReturnValue(false),
            isSystemUser: jest.fn().mockReturnValue(false),
          },
        },
        {
          provide: StructuredLogger,
          useValue: {
            setContext: jest.fn(),
            log: jest.fn(),
            error: jest.fn(),
            warn: jest.fn(),
            debug: jest.fn(),
            verbose: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(WorkflowTemplate),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(WorkflowMapping),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            create: jest.fn(),
            createQueryBuilder: jest.fn().mockReturnValue({
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              getMany: jest.fn().mockResolvedValue([]),
              getOne: jest.fn().mockResolvedValue(null),
            }),
          },
        },
      ],
    }).compile();

    service = module.get<WorkflowService>(WorkflowService);
    n8nService = module.get<N8nService>(N8nService);
    templateRepo = module.get<Repository<WorkflowTemplate>>(getRepositoryToken(WorkflowTemplate));
    mappingRepo = module.get<Repository<WorkflowMapping>>(getRepositoryToken(WorkflowMapping));

    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getHealth', () => {
    it('should return n8n health status successfully', async () => {
      const mockHealth = {
        status: 'ok',
        version: '1.97.1',
        n8nUrl: 'https://n8n.apps.getapp.sh'
      };
      
      jest.spyOn(n8nService, 'getHealth').mockResolvedValue(mockHealth);

      const result = await service.getHealth();
      
      expect(result).toEqual(mockHealth);
      expect(n8nService.getHealth).toHaveBeenCalled();
    });

    it('should handle n8n service errors', async () => {
      jest.spyOn(n8nService, 'getHealth').mockRejectedValue(new Error('Connection refused'));

      await expect(service.getHealth()).rejects.toThrow();
    });
  });

  describe('createWorkflow', () => {
    const createRequest: CreateWorkflowRequest = {
      projectId: 'test-project',
      projectType: 'web-app',
      category: 'approval',
      roles: ['manager', 'developer'],
      metadata: { description: 'Test workflow' }
    };

    it('should create workflow successfully with existing template', async () => {
      const mockN8nWorkflow = {
        id: 'n8n-123',
        name: 'test-project-approval',
        active: false,
        nodes: [],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };

      jest.spyOn(templateRepo, 'findOne').mockResolvedValue(mockTemplate as any);
      jest.spyOn(n8nService, 'createWorkflow').mockResolvedValue(mockN8nWorkflow);
      jest.spyOn(mappingRepo, 'create').mockReturnValue(mockMapping as any);
      jest.spyOn(mappingRepo, 'save').mockResolvedValue(mockMapping as any);

      const result = await service.createWorkflow(createRequest);

      expect(result).toEqual({
        mapping: expect.objectContaining({
          id: 'mapping-123',
          projectId: 'test-project',
          category: 'approval',
          n8nWorkflowId: 'n8n-workflow-123',
          status: 'active'
        }),
        n8nWorkflowId: 'n8n-123',
        appliedStages: []
      });
      expect(templateRepo.findOne).toHaveBeenCalledWith({
        where: { projectType: 'web-app', category: 'approval', active: true },
        order: { version: 'DESC' }
      });
      expect(n8nService.createWorkflow).toHaveBeenCalled();
      expect(mappingRepo.save).toHaveBeenCalled();
    });

    it('should create template if not exists', async () => {
      const newTemplate = { ...mockTemplate, id: 'new-template-123' };
      const mockN8nWorkflow = {
        id: 'n8n-123',
        name: 'test-project-approval',
        active: false,
        nodes: [],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };
      
      jest.spyOn(templateRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(templateRepo, 'save').mockResolvedValue(newTemplate as any);
      jest.spyOn(n8nService, 'createWorkflow').mockResolvedValue(mockN8nWorkflow);
      jest.spyOn(mappingRepo, 'create').mockReturnValue(mockMapping as any);
      jest.spyOn(mappingRepo, 'save').mockResolvedValue(mockMapping as any);

      const result = await service.createWorkflow(createRequest);

      expect(templateRepo.save).toHaveBeenCalled();
      expect(result.n8nWorkflowId).toBe('n8n-123');
    });

    it('should handle n8n workflow creation errors', async () => {
      jest.spyOn(templateRepo, 'findOne').mockResolvedValue(mockTemplate as any);
      jest.spyOn(n8nService, 'createWorkflow').mockRejectedValue(new Error('n8n API error'));

      await expect(service.createWorkflow(createRequest)).rejects.toThrow();
    });

    it('should handle template not found', async () => {
      const requestWithInvalidType = { ...createRequest, projectType: 'invalid-type' };

      jest.spyOn(templateRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(templateRepo, 'save').mockResolvedValue(mockTemplate as any);
      jest.spyOn(n8nService, 'createWorkflow').mockResolvedValue({
        id: 'n8n-123',
        name: 'test-project-approval',
        active: false,
        nodes: [],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      });
      jest.spyOn(mappingRepo, 'create').mockReturnValue(mockMapping as any);
      jest.spyOn(mappingRepo, 'save').mockResolvedValue(mockMapping as any);

      const result = await service.createWorkflow(requestWithInvalidType);
      
      // Should still create workflow by auto-generating template
      expect(templateRepo.save).toHaveBeenCalled();
      expect(result.n8nWorkflowId).toBe('n8n-123');
    });
  });

  describe('runWorkflow', () => {
    const createMockExecution = (id: number, status: string = 'running'): any => ({
      id,
      finished: status === 'success',
      mode: 'manual',
      startedAt: '2024-01-01T00:00:00.000Z',
      workflowId: 123,
      workflowData: {
        id: 'workflow-123',
        name: 'Test Workflow',
        active: true,
        nodes: [],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      },
      status
    });

    it('should execute workflow with numeric ID', async () => {
      const request: RunWorkflowRequest = {
        workflowInstanceId: '123',
        inputs: { test: 'data' },
      };

      const mockWorkflow = {
        id: '123',
        name: 'Test Workflow',
        active: true,
        nodes: [{ type: 'n8n-nodes-base.manualTrigger' }],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };

      const mockExecution = createMockExecution(456);
      jest.spyOn(n8nService, 'getWorkflow').mockResolvedValue(mockWorkflow);
      jest.spyOn(n8nService, 'executeWorkflow').mockResolvedValue(mockExecution);

      const result = await service.runWorkflow(request);
      
      expect(result).toEqual(mockExecution);
      expect(n8nService.executeWorkflow).toHaveBeenCalledWith(123, { test: 'data' });
    });

    it('should execute workflow with UUID and handle mapping', async () => {
      const mockUUID = '123e4567-e89b-42d3-a456-556642440000';
      const request: RunWorkflowRequest = {
        workflowInstanceId: mockUUID,
        inputs: { test: 'data' },
      };

      const mockWorkflow = {
        id: 'n8n-workflow-123',
        name: 'Test Workflow',
        active: true,
        nodes: [{ type: 'n8n-nodes-base.manualTrigger' }],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };

      const mockExecution = createMockExecution(789);
      jest.spyOn(mappingRepo, 'findOne').mockResolvedValue(mockMapping as any);
      jest.spyOn(n8nService, 'getWorkflow').mockResolvedValue(mockWorkflow);
      jest.spyOn(n8nService, 'executeWorkflow').mockResolvedValue(mockExecution);

      const result = await service.runWorkflow(request);
      
      expect(result.id).toBe(789);
      expect(n8nService.executeWorkflow).toHaveBeenCalledWith('n8n-workflow-123', { test: 'data' });
    });

    it('should handle undefined inputs', async () => {
      const request: RunWorkflowRequest = {
        workflowInstanceId: '123',
      };

      const mockWorkflow = {
        id: '123',
        name: 'Test Workflow',
        active: true,
        nodes: [{ type: 'n8n-nodes-base.manualTrigger' }],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };

      const mockExecution = createMockExecution(456);
      jest.spyOn(n8nService, 'getWorkflow').mockResolvedValue(mockWorkflow);
      jest.spyOn(n8nService, 'executeWorkflow').mockResolvedValue(mockExecution);

      const result = await service.runWorkflow(request);
      
      expect(n8nService.executeWorkflow).toHaveBeenCalledWith(123, {});
    });

    it('should throw NotFoundException for non-existent mapping', async () => {
      const mockUUID = '123e4567-e89b-42d3-a456-556642440000';
      const request: RunWorkflowRequest = {
        workflowInstanceId: mockUUID,
      };

      jest.spyOn(mappingRepo, 'findOne').mockResolvedValue(null);

      await expect(service.runWorkflow(request)).rejects.toThrow(NotFoundException);
    });

    it('should handle workflow execution errors', async () => {
      const request: RunWorkflowRequest = {
        workflowInstanceId: '123',
        inputs: { test: 'data' },
      };

      jest.spyOn(n8nService, 'executeWorkflow').mockRejectedValue(new Error('Execution failed'));

      await expect(service.runWorkflow(request)).rejects.toThrow();
    });
  });

  describe('listWorkflows', () => {
    it('should return list of active workflows from n8n with local mappings', async () => {
      const mockN8nWorkflows = [
        {
          id: 'n8n-workflow-123',
          name: 'Test Workflow',
          active: true,
          nodes: [],
          connections: {},
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        }
      ];
      const mockMappings = [mockMapping];
      
      jest.spyOn(n8nService, 'listWorkflows').mockResolvedValue(mockN8nWorkflows);
      jest.spyOn(mappingRepo, 'find').mockResolvedValue(mockMappings as any);

      const result = await service.listWorkflows();

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('_localMapping');
      expect(n8nService.listWorkflows).toHaveBeenCalled();
    });

    it('should handle n8n API errors and fallback to local mappings', async () => {
      const mockMappings = [mockMapping];
      
      jest.spyOn(n8nService, 'listWorkflows').mockRejectedValue(new Error('n8n API error'));
      
      const mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockMappings)
      };
      jest.spyOn(mappingRepo, 'createQueryBuilder').mockReturnValue(mockQueryBuilder as any);

      const result = await service.listWorkflows();

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('_localMapping');
    });
  });

  describe('archiveWorkflow', () => {
    it('should archive workflow successfully', async () => {
      const mappingId = 'mapping-123';
      const archivedMapping = { ...mockMapping, status: 'archived' as const };

      jest.spyOn(mappingRepo, 'findOne').mockResolvedValue(mockMapping as any);
      jest.spyOn(n8nService, 'activateWorkflow').mockResolvedValue({
        id: 'n8n-workflow-123',
        name: 'Test Workflow',
        active: false,
        nodes: [],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      });
      jest.spyOn(mappingRepo, 'save').mockResolvedValue(archivedMapping as any);

      const result = await service.archiveWorkflow(mappingId);

      expect(result).toEqual({
        id: mappingId,
        projectId: 'test-project',
        category: 'approval',
        templateId: 'template-123',
        templateVersion: 1,
        n8nWorkflowId: 'n8n-workflow-123',
        version: 1,
        status: 'archived',
        createdBy: 'test-user',
        createdAt: expect.any(String),
        lastExecutionId: null,
        lastExecutionAt: undefined,
        metadata: {},
        updatedAt: expect.any(String),
      });
      expect(n8nService.activateWorkflow).toHaveBeenCalledWith('n8n-workflow-123', false);
    });

    it('should throw NotFoundException for non-existent mapping', async () => {
      jest.spyOn(mappingRepo, 'findOne').mockResolvedValue(null);

      await expect(service.archiveWorkflow('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('listExecutions', () => {
    const createMockExecutionsList = (): any[] => [
      {
        id: 1,
        finished: true,
        mode: 'manual',
        startedAt: '2024-01-01T00:00:00.000Z',
        workflowId: 123,
        workflowData: {
          id: 'workflow-123',
          name: 'Test Workflow',
          active: true,
          nodes: [],
          connections: {},
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        },
        status: 'success'
      },
      {
        id: 2,
        finished: false,
        mode: 'manual',
        startedAt: '2024-01-01T00:00:00.000Z',
        workflowId: 123,
        workflowData: {
          id: 'workflow-123',
          name: 'Test Workflow',
          active: true,
          nodes: [],
          connections: {},
          createdAt: '2024-01-01T00:00:00.000Z',
          updatedAt: '2024-01-01T00:00:00.000Z'
        },
        status: 'running'
      }
    ];

    it('should return executions for a mapping', async () => {
      const mockExecutions = createMockExecutionsList();

      jest.spyOn(mappingRepo, 'findOne').mockResolvedValue(mockMapping as any);
      jest.spyOn(n8nService, 'getExecutions').mockResolvedValue(mockExecutions);

      const result = await service.listExecutions('mapping-123', 10);

      expect(result).toEqual(mockExecutions);
      expect(n8nService.getExecutions).toHaveBeenCalledWith('n8n-workflow-123', 10);
    });

    it('should throw NotFoundException for non-existent mapping', async () => {
      jest.spyOn(mappingRepo, 'findOne').mockResolvedValue(null);

      await expect(service.listExecutions('non-existent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('activateWorkflow', () => {
    it('should activate workflow successfully', async () => {
      const request = { workflowId: 'n8n-123', active: true };
      
      const mockN8nWorkflow = {
        id: 'n8n-123',
        name: 'Test Workflow',
        active: true,
        nodes: [],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };
      
      jest.spyOn(n8nService, 'activateWorkflow').mockResolvedValue(mockN8nWorkflow);

      const result = await service.activateWorkflow(request);

      expect(result).toEqual(mockN8nWorkflow);
      expect(n8nService.activateWorkflow).toHaveBeenCalledWith('n8n-123', true);
    });

    it('should deactivate workflow successfully', async () => {
      const request = { workflowId: 'n8n-123', active: false };
      
      const mockN8nWorkflow = {
        id: 'n8n-123',
        name: 'Test Workflow',
        active: false,
        nodes: [],
        connections: {},
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z'
      };
      
      jest.spyOn(n8nService, 'activateWorkflow').mockResolvedValue(mockN8nWorkflow);

      const result = await service.activateWorkflow(request);

      expect(result.active).toBe(false);
      expect(n8nService.activateWorkflow).toHaveBeenCalledWith('n8n-123', false);
    });
  });

  describe('error handling', () => {
    it('should handle database connection errors', async () => {
      const dbError = { code: 'ECONNREFUSED', message: 'Connection refused' };
      jest.spyOn(mappingRepo, 'findOne').mockRejectedValue(dbError);

      await expect(service.runWorkflow({ workflowInstanceId: '123e4567-e89b-42d3-a456-556642440000' })).rejects.toEqual(dbError);
    });

    it('should handle n8n service errors', async () => {
      const testRequest: CreateWorkflowRequest = {
        projectId: 'test-project',
        projectType: 'web-app',
        category: 'approval',
        roles: ['manager', 'developer'],
        metadata: { description: 'Test workflow' }
      };

      jest.spyOn(templateRepo, 'findOne').mockResolvedValue(mockTemplate as any);
      jest.spyOn(n8nService, 'createWorkflow').mockRejectedValue(new Error('n8n service unavailable'));

      await expect(service.createWorkflow(testRequest)).rejects.toThrow();
    });
  });
}); 