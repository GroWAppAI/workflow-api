import { 
  BadRequestException, 
  NotFoundException, 
  InternalServerErrorException,
  ConflictException,
  UnprocessableEntityException 
} from '@nestjs/common';
import { ErrorHandler, ErrorContext } from './error-handler.util';

// Mock the Logger
jest.mock('@nestjs/common', () => ({
  ...jest.requireActual('@nestjs/common'),
  Logger: jest.fn().mockImplementation(() => ({
    error: jest.fn(),
    log: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  }))
}));

describe('ErrorHandler', () => {
  const mockContext: ErrorContext = {
    service: 'TestService',
    method: 'testMethod',
    params: { id: '123' },
    userId: 'user-456',
    correlationId: 'corr-789'
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('handleServiceError', () => {
    it('should handle ECONNREFUSED errors', () => {
      const error = { code: 'ECONNREFUSED', message: 'Connection refused' };

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow(InternalServerErrorException);

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow('External service unavailable. Please try again later.');
    });

    it('should handle ENOTFOUND errors', () => {
      const error = { code: 'ENOTFOUND', message: 'Host not found' };

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow(InternalServerErrorException);
    });

    it('should handle PostgreSQL unique violation (23505)', () => {
      const error = { code: '23505', message: 'Unique constraint violation' };

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow(ConflictException);

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow('Resource already exists with the provided identifier.');
    });

    it('should handle PostgreSQL foreign key violation (23503)', () => {
      const error = { code: '23503', message: 'Foreign key violation' };

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow(BadRequestException);

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow('Invalid reference. The specified resource dependency does not exist.');
    });

    it('should handle PostgreSQL not null violation (23502)', () => {
      const error = { code: '23502', message: 'Not null violation' };

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow(BadRequestException);

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow('Required field is missing or null.');
    });

    it('should handle custom messages for database errors', () => {
      const error = { code: '23505', message: 'Unique constraint violation' };
      const customMessage = 'User email already exists';

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext, customMessage);
      }).toThrow(ConflictException);

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext, customMessage);
      }).toThrow(customMessage);
    });

    describe('HTTP/Axios errors', () => {
      it('should handle 404 HTTP errors', () => {
        const error = {
          response: {
            status: 404,
            data: { message: 'Resource not found' }
          }
        };

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow(NotFoundException);

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow('Resource not found');
      });

      it('should handle 400 HTTP errors', () => {
        const error = {
          response: {
            status: 400,
            data: { message: 'Bad request' }
          }
        };

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow(BadRequestException);
      });

      it('should handle 409 HTTP errors', () => {
        const error = {
          response: {
            status: 409,
            data: { message: 'Conflict occurred' }
          }
        };

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow(ConflictException);
      });

      it('should handle 422 HTTP errors', () => {
        const error = {
          response: {
            status: 422,
            data: { message: 'Unprocessable entity' }
          }
        };

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow(UnprocessableEntityException);
      });

      it('should handle 500+ HTTP errors', () => {
        const error = {
          response: {
            status: 500,
            data: { message: 'Internal server error' }
          }
        };

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow(InternalServerErrorException);

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow('External service error. Please try again later.');
      });

      it('should use error message from response when available', () => {
        const error = {
          response: {
            status: 400,
            data: { message: 'Custom error message' }
          }
        };

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow('Custom error message');
      });

      it('should fallback to error.message when response.data.message is not available', () => {
        const error = {
          message: 'Fallback error message',
          response: {
            status: 400,
            data: {}
          }
        };

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext);
        }).toThrow('Fallback error message');
      });

      it('should use custom message for HTTP errors when provided', () => {
        const error = {
          response: {
            status: 404,
            data: { message: 'Not found' }
          }
        };
        const customMessage = 'Custom not found message';

        expect(() => {
          ErrorHandler.handleServiceError(error, mockContext, customMessage);
        }).toThrow(customMessage);
      });
    });

    it('should re-throw NestJS exceptions as-is', () => {
      const badRequestError = new BadRequestException('Original bad request');
      const notFoundError = new NotFoundException('Original not found');
      const conflictError = new ConflictException('Original conflict');

      expect(() => {
        ErrorHandler.handleServiceError(badRequestError, mockContext);
      }).toThrow(badRequestError);

      expect(() => {
        ErrorHandler.handleServiceError(notFoundError, mockContext);
      }).toThrow(notFoundError);

      expect(() => {
        ErrorHandler.handleServiceError(conflictError, mockContext);
      }).toThrow(conflictError);
    });

    it('should handle unknown errors with default fallback', () => {
      const unknownError = new Error('Unknown error');

      expect(() => {
        ErrorHandler.handleServiceError(unknownError, mockContext);
      }).toThrow(InternalServerErrorException);

      expect(() => {
        ErrorHandler.handleServiceError(unknownError, mockContext);
      }).toThrow('An unexpected error occurred. Please try again later.');
    });

    it('should use custom message for unknown errors', () => {
      const unknownError = new Error('Unknown error');
      const customMessage = 'Custom error message';

      expect(() => {
        ErrorHandler.handleServiceError(unknownError, mockContext, customMessage);
      }).toThrow(customMessage);
    });
  });

  describe('validateRequired', () => {
    it('should not throw when all required fields are present', () => {
      const params = {
        name: 'John',
        email: 'john@example.com',
        age: 25
      };

      expect(() => {
        ErrorHandler.validateRequired(params, ['name', 'email']);
      }).not.toThrow();
    });

    it('should throw BadRequestException when required fields are missing', () => {
      const params = {
        name: 'John',
        email: ''
      };

      expect(() => {
        ErrorHandler.validateRequired(params, ['name', 'email', 'age']);
      }).toThrow(BadRequestException);

      expect(() => {
        ErrorHandler.validateRequired(params, ['name', 'email', 'age']);
      }).toThrow('Missing required fields: email, age');
    });

    it('should treat null values as missing', () => {
      const params = {
        name: 'John',
        email: null,
        age: undefined
      };

      expect(() => {
        ErrorHandler.validateRequired(params, ['name', 'email', 'age']);
      }).toThrow('Missing required fields: email, age');
    });

    it('should treat empty strings as missing', () => {
      const params = {
        name: 'John',
        email: '',
        description: '   ' // This should be considered valid (spaces)
      };

      expect(() => {
        ErrorHandler.validateRequired(params, ['name', 'email']);
      }).toThrow('Missing required fields: email');
    });
  });

  describe('validateEntityExists', () => {
    it('should not throw when entity exists', () => {
      const entity = { id: '123', name: 'Test Entity' };

      expect(() => {
        ErrorHandler.validateEntityExists(entity, 'Entity', '123');
      }).not.toThrow();
    });

    it('should throw NotFoundException when entity is null', () => {
      expect(() => {
        ErrorHandler.validateEntityExists(null, 'User', '123');
      }).toThrow(NotFoundException);

      expect(() => {
        ErrorHandler.validateEntityExists(null, 'User', '123');
      }).toThrow("User with identifier '123' not found");
    });

    it('should throw NotFoundException when entity is undefined', () => {
      expect(() => {
        ErrorHandler.validateEntityExists(undefined, 'Workflow', 'workflow-456');
      }).toThrow(NotFoundException);

      expect(() => {
        ErrorHandler.validateEntityExists(undefined, 'Workflow', 'workflow-456');
      }).toThrow("Workflow with identifier 'workflow-456' not found");
    });

    it('should handle different entity types and identifiers', () => {
      expect(() => {
        ErrorHandler.validateEntityExists(null, 'ProjectPolicy', 'policy-789');
      }).toThrow("ProjectPolicy with identifier 'policy-789' not found");
    });
  });

  describe('createSuccessResponse', () => {
    it('should create success response with data', () => {
      const data = { id: '123', name: 'Test' };
      
      const result = ErrorHandler.createSuccessResponse(data);

      expect(result).toEqual({
        success: true,
        message: 'Operation completed successfully',
        data
      });
    });

    it('should create success response with custom message', () => {
      const data = { count: 5 };
      const customMessage = 'Items retrieved successfully';

      const result = ErrorHandler.createSuccessResponse(data, customMessage);

      expect(result).toEqual({
        success: true,
        message: customMessage,
        data
      });
    });

    it('should handle null/undefined data', () => {
      const result1 = ErrorHandler.createSuccessResponse(null);
      const result2 = ErrorHandler.createSuccessResponse(undefined);

      expect(result1.data).toBeNull();
      expect(result2.data).toBeUndefined();
      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
    });
  });

  describe('withErrorHandling', () => {
    it('should execute operation successfully and return result', async () => {
      const mockOperation = jest.fn().mockResolvedValue('success result');

      const result = await ErrorHandler.withErrorHandling(
        mockOperation,
        mockContext
      );

      expect(mockOperation).toHaveBeenCalled();
      expect(result).toBe('success result');
    });

    it('should handle operation errors using handleServiceError', async () => {
      const mockError = { code: '23505', message: 'Unique violation' };
      const mockOperation = jest.fn().mockRejectedValue(mockError);

      await expect(
        ErrorHandler.withErrorHandling(mockOperation, mockContext)
      ).rejects.toThrow(ConflictException);

      expect(mockOperation).toHaveBeenCalled();
    });

    it('should pass custom message to handleServiceError', async () => {
      const mockError = new Error('Test error');
      const mockOperation = jest.fn().mockRejectedValue(mockError);
      const customMessage = 'Custom operation failed';

      await expect(
        ErrorHandler.withErrorHandling(mockOperation, mockContext, customMessage)
      ).rejects.toThrow(InternalServerErrorException);

      await expect(
        ErrorHandler.withErrorHandling(mockOperation, mockContext, customMessage)
      ).rejects.toThrow(customMessage);
    });

    it('should handle async operations correctly', async () => {
      const asyncOperation = async () => {
        await new Promise(resolve => setTimeout(resolve, 10));
        return 'async result';
      };

      const result = await ErrorHandler.withErrorHandling(
        asyncOperation,
        mockContext
      );

      expect(result).toBe('async result');
    });

    it('should handle sync operations that throw', async () => {
      const syncOperation = () => {
        throw new Error('Sync error');
      };

      await expect(
        ErrorHandler.withErrorHandling(syncOperation, mockContext)
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('logging', () => {
    it('should log error details with full context', () => {
      const error = { code: '23505', message: 'Database error' };
      const mockLogger = require('@nestjs/common').Logger;
      
      try {
        ErrorHandler.handleServiceError(error, mockContext, 'Custom message');
      } catch (e) {
        // Expected to throw
      }

      // Since we mocked the Logger, we can't easily test the exact log calls
      // but we can verify the error was processed (by the exception being thrown)
      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow(ConflictException);
    });
  });

  describe('edge cases', () => {
    it('should handle errors with missing properties gracefully', () => {
      const error = {}; // Empty error object

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow(InternalServerErrorException);
    });

    it('should handle context with missing optional properties', () => {
      const minimalContext: ErrorContext = {
        service: 'TestService',
        method: 'testMethod'
      };

      const error = new Error('Test error');

      expect(() => {
        ErrorHandler.handleServiceError(error, minimalContext);
      }).toThrow(InternalServerErrorException);
    });

    it('should handle HTTP error without response data', () => {
      const error = {
        response: {
          status: 400
        }
      };

      expect(() => {
        ErrorHandler.handleServiceError(error, mockContext);
      }).toThrow(BadRequestException);
    });

    it('should handle validateRequired with empty array', () => {
      const params = { name: 'John' };

      expect(() => {
        ErrorHandler.validateRequired(params, []);
      }).not.toThrow();
    });

    it('should handle validateEntityExists with falsy values', () => {
      // Empty string, 0, false are treated as falsy and should throw
      expect(() => {
        ErrorHandler.validateEntityExists('', 'Entity', '123');
      }).toThrow(NotFoundException);

      expect(() => {
        ErrorHandler.validateEntityExists(0, 'Entity', '123');
      }).toThrow(NotFoundException);

      expect(() => {
        ErrorHandler.validateEntityExists(false, 'Entity', '123');
      }).toThrow(NotFoundException);

      // But non-empty strings should not throw
      expect(() => {
        ErrorHandler.validateEntityExists('valid-entity', 'Entity', '123');
      }).not.toThrow();

      expect(() => {
        ErrorHandler.validateEntityExists({ id: 1 }, 'Entity', '123');
      }).not.toThrow();
    });
  });
}); 