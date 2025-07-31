import { Test, TestingModule } from '@nestjs/testing';
import { WorkflowController } from '../../../../src/workflow/workflow.controller';
import { WorkflowService } from '../../../../src/workflow/workflow.service';
import { CreateWorkflowDto } from '../../../../src/workflow/dto/create-workflow.dto';
import { UpdateWorkflowDto } from '../../../../src/workflow/dto/update-workflow.dto';

describe('WorkflowController', () => {
  let controller: WorkflowController;
  let service: WorkflowService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WorkflowController],
      providers: [
        {
          provide: WorkflowService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
            execute: jest.fn(),
            getStatus: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<WorkflowController>(WorkflowController);
    service = module.get<WorkflowService>(WorkflowService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a workflow successfully', async () => {
      const createWorkflowDto: CreateWorkflowDto = {
        name: 'Test Workflow',
        description: 'A test workflow',
        steps: [
          { name: 'Step 1', type: 'action', config: { action: 'test' } }
        ]
      };
      const expectedResult = {
        id: 'wf-123',
        name: 'Test Workflow',
        description: 'A test workflow',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      jest.spyOn(service, 'create').mockResolvedValue(expectedResult);

      const result = await controller.create(createWorkflowDto);

      expect(result).toEqual(expectedResult);
      expect(service.create).toHaveBeenCalledWith(createWorkflowDto);
    });

    it('should handle validation errors', async () => {
      const createWorkflowDto: CreateWorkflowDto = {
        name: '',
        description: '',
        steps: []
      };

      jest.spyOn(service, 'create').mockRejectedValue(new Error('Validation failed'));

      await expect(controller.create(createWorkflowDto)).rejects.toThrow('Validation failed');
    });
  });

  describe('findAll', () => {
    it('should return all workflows', async () => {
      const expectedResult = [
        {
          id: 'wf-123',
          name: 'Workflow 1',
          description: 'First workflow',
          status: 'active'
        },
        {
          id: 'wf-456',
          name: 'Workflow 2',
          description: 'Second workflow',
          status: 'inactive'
        }
      ];

      jest.spyOn(service, 'findAll').mockResolvedValue(expectedResult);

      const result = await controller.findAll();

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalled();
    });

    it('should return empty array when no workflows exist', async () => {
      jest.spyOn(service, 'findAll').mockResolvedValue([]);

      const result = await controller.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return a workflow by id', async () => {
      const id = 'wf-123';
      const expectedResult = {
        id: 'wf-123',
        name: 'Test Workflow',
        description: 'A test workflow',
        status: 'active',
        steps: [
          { name: 'Step 1', type: 'action', config: { action: 'test' } }
        ]
      };

      jest.spyOn(service, 'findOne').mockResolvedValue(expectedResult);

      const result = await controller.findOne(id);

      expect(result).toEqual(expectedResult);
      expect(service.findOne).toHaveBeenCalledWith(id);
    });

    it('should throw error for non-existent workflow', async () => {
      const id = 'wf-nonexistent';

      jest.spyOn(service, 'findOne').mockRejectedValue(new Error('Workflow not found'));

      await expect(controller.findOne(id)).rejects.toThrow('Workflow not found');
    });
  });

  describe('update', () => {
    it('should update a workflow successfully', async () => {
      const id = 'wf-123';
      const updateWorkflowDto: UpdateWorkflowDto = {
        name: 'Updated Workflow',
        description: 'Updated description'
      };
      const expectedResult = {
        id: 'wf-123',
        name: 'Updated Workflow',
        description: 'Updated description',
        status: 'active',
        updatedAt: new Date()
      };

      jest.spyOn(service, 'update').mockResolvedValue(expectedResult);

      const result = await controller.update(id, updateWorkflowDto);

      expect(result).toEqual(expectedResult);
      expect(service.update).toHaveBeenCalledWith(id, updateWorkflowDto);
    });

    it('should throw error when updating non-existent workflow', async () => {
      const id = 'wf-nonexistent';
      const updateWorkflowDto: UpdateWorkflowDto = {
        name: 'Updated Workflow'
      };

      jest.spyOn(service, 'update').mockRejectedValue(new Error('Workflow not found'));

      await expect(controller.update(id, updateWorkflowDto)).rejects.toThrow('Workflow not found');
    });
  });

  describe('remove', () => {
    it('should remove a workflow successfully', async () => {
      const id = 'wf-123';
      const expectedResult = {
        success: true,
        message: 'Workflow deleted successfully'
      };

      jest.spyOn(service, 'remove').mockResolvedValue(expectedResult);

      const result = await controller.remove(id);

      expect(result).toEqual(expectedResult);
      expect(service.remove).toHaveBeenCalledWith(id);
    });

    it('should throw error when removing non-existent workflow', async () => {
      const id = 'wf-nonexistent';

      jest.spyOn(service, 'remove').mockRejectedValue(new Error('Workflow not found'));

      await expect(controller.remove(id)).rejects.toThrow('Workflow not found');
    });
  });

  describe('execute', () => {
    it('should execute a workflow successfully', async () => {
      const id = 'wf-123';
      const executionData = { input: 'test data' };
      const expectedResult = {
        executionId: 'exec-123',
        workflowId: 'wf-123',
        status: 'running',
        startedAt: new Date()
      };

      jest.spyOn(service, 'execute').mockResolvedValue(expectedResult);

      const result = await controller.execute(id, executionData);

      expect(result).toEqual(expectedResult);
      expect(service.execute).toHaveBeenCalledWith(id, executionData);
    });

    it('should throw error when executing non-existent workflow', async () => {
      const id = 'wf-nonexistent';
      const executionData = { input: 'test data' };

      jest.spyOn(service, 'execute').mockRejectedValue(new Error('Workflow not found'));

      await expect(controller.execute(id, executionData)).rejects.toThrow('Workflow not found');
    });
  });

  describe('getStatus', () => {
    it('should return workflow execution status', async () => {
      const executionId = 'exec-123';
      const expectedResult = {
        executionId: 'exec-123',
        status: 'completed',
        progress: 100,
        result: { output: 'success' },
        completedAt: new Date()
      };

      jest.spyOn(service, 'getStatus').mockResolvedValue(expectedResult);

      const result = await controller.getStatus(executionId);

      expect(result).toEqual(expectedResult);
      expect(service.getStatus).toHaveBeenCalledWith(executionId);
    });

    it('should throw error for non-existent execution', async () => {
      const executionId = 'exec-nonexistent';

      jest.spyOn(service, 'getStatus').mockRejectedValue(new Error('Execution not found'));

      await expect(controller.getStatus(executionId)).rejects.toThrow('Execution not found');
    });
  });
}); 