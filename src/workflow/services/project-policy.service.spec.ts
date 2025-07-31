import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProjectPolicyService, CreateProjectRequest } from './project-policy.service';
import { WorkflowService } from '../workflow.service';
import { ProjectPolicy, ProjectPolicyDef } from '../entities/project-policy.entity';
import { WorkflowTemplate } from '../entities/workflow-template.entity';
import { WorkflowMapping } from '../entities/workflow-mapping.entity';
import { ConfigService } from '@nestjs/config';
import { AuthContextService } from '../../auth/auth-context.service';
import { StructuredLogger } from '../../common/logging/logger.service';

describe('ProjectPolicyService', () => {
  let service: ProjectPolicyService;
  let workflowService: WorkflowService;
  let projectPolicyRepo: Repository<ProjectPolicy>;
  let workflowTemplateRepo: Repository<WorkflowTemplate>;
  let workflowMappingRepo: Repository<WorkflowMapping>;

  const mockProjectPolicy = {
    id: 'policy-123',
    name: 'web-app-default-policy',
    projectType: 'web-app',
    version: 1,
    active: true,
    policyDef: {
      projectType: 'web-app',
      version: 1,
      description: 'Default policy for web-app projects',
      workflows: [
        {
          category: 'dev-workflow-on-project',
          templateName: 'dev',
          required: true,
          autoCreate: true,
          roles: ['developer', 'dev-lead'],
          triggers: ['code-change', 'pull-request']
        },
        {
          category: 'qa-workflow-on-project',
          templateName: 'qa',
          required: false,
          autoCreate: true,
          roles: ['qa-tester', 'qa-lead'],
          triggers: ['dev-complete', 'qa-request']
        }
      ],
      globalSettings: {
        defaultApprovers: ['lead'],
        notificationChannels: ['email', 'slack'],
        securityLevel: 'medium' as const,
        environment: 'production' as const
      }
    },
    createdBy: 'system',
    createdAt: new Date(),
    updatedAt: new Date(),
    toDTO: jest.fn().mockReturnValue({
      id: 'policy-123',
      name: 'web-app-default-policy',
      projectType: 'web-app',
      version: 1,
      active: true,
      policyDef: {
        projectType: 'web-app',
        version: 1,
        description: 'Default policy for web-app projects',
        workflows: [],
        globalSettings: {}
      },
      createdBy: 'system',
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z'
    })
  };

  const mockWorkflowTemplate = {
    id: 'template-123',
    name: 'web-app-dev-workflow-on-project',
    projectType: 'web-app',
    category: 'dev-workflow-on-project',
    version: 1,
    active: true,
    templateDef: {
      description: 'Development workflow template',
      stages: []
    },
    createdBy: 'system',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockWorkflowMapping = {
    id: 'mapping-123',
    projectId: 'test-project',
    category: 'dev-workflow-on-project',
    templateId: 'template-123',
    templateVersion: 1,
    n8nWorkflowId: 'n8n-123',
    version: 1,
    status: 'active' as const,
    createdBy: 'system',
    createdAt: new Date(),
    lastExecutionId: null,
    lastExecutionAt: null,
    metadata: {},
    updatedAt: new Date()
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectPolicyService,
        {
          provide: getRepositoryToken(ProjectPolicy),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            remove: jest.fn(),
            create: jest.fn(),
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
            find: jest.fn(),
            save: jest.fn(),
            create: jest.fn(),
            count: jest.fn(),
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
          provide: WorkflowService,
          useValue: {
            createWorkflow: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ProjectPolicyService>(ProjectPolicyService);
    workflowService = module.get<WorkflowService>(WorkflowService);
    projectPolicyRepo = module.get<Repository<ProjectPolicy>>(getRepositoryToken(ProjectPolicy));
    workflowTemplateRepo = module.get<Repository<WorkflowTemplate>>(getRepositoryToken(WorkflowTemplate));
    workflowMappingRepo = module.get<Repository<WorkflowMapping>>(getRepositoryToken(WorkflowMapping));

    // Set environment variable for n8n URL
    process.env.N8N_URL = 'https://n8n.apps.getapp.sh';

    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  afterEach(() => {
    delete process.env.N8N_URL;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('initializeProject', () => {
    const createProjectRequest: CreateProjectRequest = {
      projectId: 'test-project',
      projectType: 'web-app',
      environment: 'production',
      autoCreateWorkflows: true
    };

    it('should initialize project with workflows successfully', async () => {
      const mockCreatedWorkflow = {
        mapping: {
          id: 'mapping-123',
          projectId: 'test-project',
          category: 'dev-workflow-on-project',
          templateId: 'template-123',
          templateVersion: 1,
          n8nWorkflowId: 'n8n-123',
          version: 1,
          status: 'active',
          createdBy: 'system',
          createdAt: '2024-01-01T00:00:00.000Z',
          lastExecutionId: null,
          lastExecutionAt: undefined,
          metadata: {},
          updatedAt: '2024-01-01T00:00:00.000Z'
        },
        n8nWorkflowId: 'n8n-123',
        appliedStages: []
      };

      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);
      jest.spyOn(workflowTemplateRepo, 'findOne').mockResolvedValue(mockWorkflowTemplate as any);
      jest.spyOn(workflowService, 'createWorkflow').mockResolvedValue(mockCreatedWorkflow);

      const result = await service.initializeProject(createProjectRequest);

      expect(result).toEqual({
        projectId: 'test-project',
        createdWorkflows: [
          {
            category: 'dev-workflow-on-project',
            workflowId: 'mapping-123',
            n8nWorkflowId: 'n8n-123',
            status: 'created'
          },
          {
            category: 'qa-workflow-on-project',
            workflowId: 'mapping-123',
            n8nWorkflowId: 'n8n-123',
            status: 'created'
          }
        ],
        skippedWorkflows: [],
        policy: mockProjectPolicy.policyDef
      });

      expect(workflowService.createWorkflow).toHaveBeenCalledTimes(2);
    });

    it('should create default policy if none exists', async () => {
      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue(mockProjectPolicy as any);
      jest.spyOn(workflowTemplateRepo, 'findOne').mockResolvedValue(mockWorkflowTemplate as any);
      jest.spyOn(workflowService, 'createWorkflow').mockResolvedValue({
        mapping: {
          id: 'mapping-123',
          projectId: 'test-project',
          category: 'dev-workflow-on-project',
          templateId: 'template-123',
          templateVersion: 1,
          n8nWorkflowId: 'n8n-123',
          version: 1,
          status: 'active',
          createdBy: 'system',
          createdAt: '2024-01-01T00:00:00.000Z',
          lastExecutionId: null,
          lastExecutionAt: undefined,
          metadata: {},
          updatedAt: '2024-01-01T00:00:00.000Z'
        },
        n8nWorkflowId: 'n8n-123',
        appliedStages: []
      });

      const result = await service.initializeProject(createProjectRequest);

      expect(projectPolicyRepo.save).toHaveBeenCalled();
      expect(result.projectId).toBe('test-project');
      expect(result.createdWorkflows).toHaveLength(2);
    });

    it('should skip workflows when autoCreateWorkflows is false', async () => {
      const requestWithoutAutoCreate = {
        ...createProjectRequest,
        autoCreateWorkflows: false
      };

      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);

      const result = await service.initializeProject(requestWithoutAutoCreate);

      expect(result.createdWorkflows).toHaveLength(0);
      expect(result.skippedWorkflows).toHaveLength(2);
      expect(workflowService.createWorkflow).not.toHaveBeenCalled();
    });

    it('should handle workflow creation errors gracefully', async () => {
      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);
      jest.spyOn(workflowTemplateRepo, 'findOne').mockResolvedValue(mockWorkflowTemplate as any);
      jest.spyOn(workflowService, 'createWorkflow').mockRejectedValue(new Error('Creation failed'));

      const result = await service.initializeProject(createProjectRequest);

      expect(result.createdWorkflows).toHaveLength(0);
      expect(result.skippedWorkflows).toHaveLength(2);
      expect(result.skippedWorkflows[0].reason).toContain('Creation failed');
    });
  });

  describe('getProjectPolicy', () => {
    it('should return existing policy', async () => {
      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);

      const result = await service.getProjectPolicy('web-app');

      expect(projectPolicyRepo.findOne).toHaveBeenCalledWith({
        where: { projectType: 'web-app', active: true },
        order: { version: 'DESC' }
      });
      expect(result).toEqual(mockProjectPolicy);
    });

    it('should create default policy for web-app if none exists', async () => {
      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue(mockProjectPolicy as any);

      const result = await service.getProjectPolicy('web-app');

      expect(projectPolicyRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'web-app-default-policy',
          projectType: 'web-app',
          version: 1,
          active: true,
          createdBy: 'test-user',
        })
      );
      expect(result).toEqual(mockProjectPolicy);
    });

    it('should create default policy for microservice project type', async () => {
      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue({
        ...mockProjectPolicy,
        projectType: 'microservice'
      } as any);

      const result = await service.getProjectPolicy('microservice');

      expect(projectPolicyRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'microservice-default-policy',
          projectType: 'microservice'
        })
      );
    });

    it('should create generic default policy for unknown project types', async () => {
      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue({
        ...mockProjectPolicy,
        projectType: 'custom-type'
      } as any);

      const result = await service.getProjectPolicy('custom-type');

      expect(projectPolicyRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'custom-type-default-policy',
          projectType: 'custom-type'
        })
      );
    });
  });

  describe('getProjectWorkflows', () => {
    it('should return project workflows', async () => {
      const mockWorkflows = [{
        id: 'mapping-123',
        projectId: 'project-123',
        category: 'approval',
        n8nWorkflowId: 'n8n-123',
        metadata: { autoCreated: true },
        toDTO: jest.fn().mockReturnValue({
          id: 'mapping-123',
          projectId: 'project-123',
          category: 'approval',
          n8nWorkflowId: 'n8n-123',
          status: 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        })
      }];
      
      jest.spyOn(workflowMappingRepo, 'find').mockResolvedValue(mockWorkflows as any);

      const result = await service.getProjectWorkflows('test-project');

      expect(workflowMappingRepo.find).toHaveBeenCalledWith({
        where: { projectId: 'test-project' },
        relations: ['template']
      });

      // Expect the transformed result structure
      expect(result).toEqual([{
        id: 'mapping-123',
        projectId: 'project-123',
        category: 'approval',
        n8nWorkflowId: 'n8n-123',
        status: 'active',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
        n8nUrl: 'https://n8n.apps.getapp.sh/workflow/n8n-123',
        isAutoCreated: true
      }]);
    });

    it('should return empty array if no workflows found', async () => {
      jest.spyOn(workflowMappingRepo, 'find').mockResolvedValue([]);

      const result = await service.getProjectWorkflows('non-existent-project');

      expect(result).toEqual([]);
    });
  });

  describe('getProjectStats', () => {
    it('should return project statistics', async () => {
      const mockMappings = [
        { ...mockWorkflowMapping, category: 'dev', status: 'active', lastExecutionAt: new Date('2024-01-01') },
        { ...mockWorkflowMapping, category: 'qa', status: 'archived', lastExecutionAt: new Date('2024-01-02') }
      ];

      jest.spyOn(service, 'getProjectWorkflows').mockResolvedValue(mockMappings as any);

      const result = await service.getProjectStats('test-project');

      expect(result).toEqual({
        totalWorkflows: 2,
        byCategory: {
          dev: 1,
          qa: 1
        },
        byStatus: {
          active: 1,
          archived: 1
        },
        lastActivity: mockMappings[1].lastExecutionAt
      });
    });
  });

  describe('getRoleTemplates', () => {
    it('should return role templates', async () => {
      const result = await service.getRoleTemplates();

      expect(result).toHaveProperty('dev');
      expect(result).toHaveProperty('qa');
      expect(result).toHaveProperty('product-owner');
      expect(result).toHaveProperty('deploy');
    });
  });

  describe('createOrUpdatePolicy', () => {
    const policyDef: ProjectPolicyDef = {
      projectType: 'web-app',
      version: 1,
      description: 'Updated policy',
      workflows: [],
      globalSettings: {}
    };

    it('should create new policy if none exists', async () => {
            const policyDef = {
        description: 'Updated policy',
        projectType: 'web-app',  
        workflows: [],
        globalSettings: {},
        version: 1
      };

      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue(mockProjectPolicy as any);

      const result = await service.createOrUpdatePolicy('web-app', policyDef, 'admin');

      expect(projectPolicyRepo.save).toHaveBeenCalledWith({
        name: 'web-app-policy-v1',
        projectType: 'web-app',
        version: 1,
        active: true,
        policyDef: { ...policyDef, version: 1 },
        createdBy: 'test-user',
      });
      expect(result).toEqual(mockProjectPolicy);
    });

    it('should increment version when updating existing policy', async () => {
      const existingPolicy = { ...mockProjectPolicy, version: 2 };
      
      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(existingPolicy as any);
      jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue(mockProjectPolicy as any);

      const result = await service.createOrUpdatePolicy('web-app', policyDef, 'admin');

      expect(projectPolicyRepo.save).toHaveBeenCalledTimes(2); // Deactivate old + create new
      expect(projectPolicyRepo.save).toHaveBeenCalledWith({
        name: 'web-app-policy-v3',
        projectType: 'web-app',
        version: 3,
        active: true,
        policyDef: { ...policyDef, version: 3 },
        createdBy: 'test-user'
      });
    });
  });

  describe('CRUD operations', () => {
    describe('listPolicies', () => {
      it('should return list of policies', async () => {
        const mockPolicies = [mockProjectPolicy, { ...mockProjectPolicy, id: 'policy-456' }];
        
        jest.spyOn(projectPolicyRepo, 'find').mockResolvedValue(mockPolicies as any);

        const result = await service.listPolicies();

        expect(projectPolicyRepo.find).toHaveBeenCalledWith({
          order: { createdAt: 'DESC' }
        });
        expect(result).toHaveLength(2);
        expect(mockProjectPolicy.toDTO).toHaveBeenCalled();
      });

      it('should handle database errors', async () => {
        jest.spyOn(projectPolicyRepo, 'find').mockRejectedValue(new Error('Database error'));

        await expect(service.listPolicies()).rejects.toThrow(BadRequestException);
      });
    });

    describe('getPolicyById', () => {
      it('should return policy by ID', async () => {
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);

        const result = await service.getPolicyById('policy-123');

        expect(projectPolicyRepo.findOne).toHaveBeenCalledWith({ where: { id: 'policy-123' } });
        expect(result).toEqual(mockProjectPolicy.toDTO());
      });

      it('should throw NotFoundException if policy not found', async () => {
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);

        await expect(service.getPolicyById('non-existent')).rejects.toThrow(NotFoundException);
      });
    });

    describe('createPolicy', () => {
      const policyData = {
        name: 'New Policy',
        projectType: 'web-app',
        description: 'A new policy',
        workflows: [],
        globalSettings: {}
      };

      it('should create policy successfully', async () => {
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);
        jest.spyOn(projectPolicyRepo, 'create').mockReturnValue(mockProjectPolicy as any);
        jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue(mockProjectPolicy as any);

        const result = await service.createPolicy(policyData);

        expect(projectPolicyRepo.create).toHaveBeenCalled();
        expect(projectPolicyRepo.save).toHaveBeenCalled();
        expect(result).toEqual(mockProjectPolicy.toDTO());
      });

      it('should throw BadRequestException for duplicate policy', async () => {
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);

        await expect(service.createPolicy(policyData)).rejects.toThrow(BadRequestException);
      });

      it('should throw BadRequestException for missing required fields', async () => {
        const invalidData = { name: 'Test' }; // Missing required fields

        await expect(service.createPolicy(invalidData)).rejects.toThrow(BadRequestException);
      });
    });

    describe('updatePolicy', () => {
      const updateData = {
        name: 'Updated Policy',
        description: 'Updated description',
        version: 2
      };

      it('should update policy successfully', async () => {
        const updatedPolicy = { ...mockProjectPolicy, ...updateData };
        
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);
        jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue(updatedPolicy as any);

        const result = await service.updatePolicy('policy-123', updateData);

        expect(projectPolicyRepo.save).toHaveBeenCalled();
        expect(result).toEqual(updatedPolicy.toDTO());
      });

      it('should throw NotFoundException if policy not found', async () => {
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);

        await expect(service.updatePolicy('non-existent', updateData)).rejects.toThrow(NotFoundException);
      });
    });

    describe('deletePolicy', () => {
      it('should hard delete policy if not in use', async () => {
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);
        jest.spyOn(workflowMappingRepo, 'count').mockResolvedValue(0);
        jest.spyOn(projectPolicyRepo, 'remove').mockResolvedValue(mockProjectPolicy as any);

        const result = await service.deletePolicy('policy-123');

        expect(projectPolicyRepo.remove).toHaveBeenCalledWith(mockProjectPolicy);
        expect(result.message).toContain('has been deleted successfully');
      });

      it('should soft delete policy if in use', async () => {
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);
        jest.spyOn(workflowMappingRepo, 'count').mockResolvedValue(5);
        jest.spyOn(projectPolicyRepo, 'save').mockResolvedValue({
          ...mockProjectPolicy,
          active: false
        } as any);

        const result = await service.deletePolicy('policy-123');

        expect(projectPolicyRepo.save).toHaveBeenCalled();
        expect(result.message).toContain('deactivated');
        expect(result.message).toContain('5 workflows');
      });

      it('should throw NotFoundException if policy not found', async () => {
        jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(null);

        await expect(service.deletePolicy('non-existent')).rejects.toThrow(NotFoundException);
      });
    });
  });

  describe('error handling', () => {
    it('should handle repository errors gracefully', async () => {
      jest.spyOn(projectPolicyRepo, 'findOne').mockRejectedValue(new Error('Database connection lost'));

      await expect(service.getProjectPolicy('web-app')).rejects.toThrow();
    });

    it('should handle workflow service errors during project initialization', async () => {
      jest.spyOn(projectPolicyRepo, 'findOne').mockResolvedValue(mockProjectPolicy as any);
      jest.spyOn(workflowTemplateRepo, 'findOne').mockResolvedValue(mockWorkflowTemplate as any);
      jest.spyOn(workflowService, 'createWorkflow').mockRejectedValue(new Error('N8n service unavailable'));

      const result = await service.initializeProject({
        projectId: 'test-project',
        projectType: 'web-app',
        autoCreateWorkflows: true
      });

      expect(result.skippedWorkflows).toHaveLength(2);
      expect(result.createdWorkflows).toHaveLength(0);
    });
  });
}); 