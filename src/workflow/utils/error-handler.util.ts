import { 
  BadRequestException, 
  NotFoundException, 
  InternalServerErrorException,
  ConflictException,
  UnprocessableEntityException,
  Logger 
} from '@nestjs/common';

export interface ErrorContext {
  service: string;
  method: string;
  params?: Record<string, any>;
  userId?: string;
  correlationId?: string;
}

export class ErrorHandler {
  private static logger = new Logger('ErrorHandler');

  /**
   * Handle and transform database/external service errors into proper NestJS exceptions
   */
  static handleServiceError(
    error: any, 
    context: ErrorContext, 
    customMessage?: string
  ): never {
    const logContext = {
      service: context.service,
      method: context.method,
      params: context.params,
      userId: context.userId,
      correlationId: context.correlationId,
      errorType: error.constructor.name,
      originalMessage: error.message
    };

    // Log the error with full context
    this.logger.error(
      `${context.service}.${context.method} failed: ${customMessage || error.message}`,
      logContext
    );

    // Transform common error types
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      throw new InternalServerErrorException(
        customMessage || 'External service unavailable. Please try again later.'
      );
    }

    if (error.code === '23505') { // PostgreSQL unique violation
      throw new ConflictException(
        customMessage || 'Resource already exists with the provided identifier.'
      );
    }

    if (error.code === '23503') { // PostgreSQL foreign key violation
      throw new BadRequestException(
        customMessage || 'Invalid reference. The specified resource dependency does not exist.'
      );
    }

    if (error.code === '23502') { // PostgreSQL not null violation
      throw new BadRequestException(
        customMessage || 'Required field is missing or null.'
      );
    }

    // Handle Axios/HTTP errors
    if (error.response?.status) {
      const status = error.response.status;
      const message = error.response.data?.message || error.message;
      
      if (status === 404) {
        throw new NotFoundException(customMessage || message);
      }
      if (status === 400) {
        throw new BadRequestException(customMessage || message);
      }
      if (status === 409) {
        throw new ConflictException(customMessage || message);
      }
      if (status === 422) {
        throw new UnprocessableEntityException(customMessage || message);
      }
      if (status >= 500) {
        throw new InternalServerErrorException(
          customMessage || 'External service error. Please try again later.'
        );
      }
    }

    // Handle NestJS exceptions (re-throw as-is)
    if (error instanceof BadRequestException || 
        error instanceof NotFoundException || 
        error instanceof ConflictException ||
        error instanceof UnprocessableEntityException ||
        error instanceof InternalServerErrorException) {
      throw error;
    }

    // Default fallback
    throw new InternalServerErrorException(
      customMessage || 'An unexpected error occurred. Please try again later.'
    );
  }

  /**
   * Validate required parameters and throw appropriate errors
   */
  static validateRequired(params: Record<string, any>, requiredFields: string[]): void {
    const missing = requiredFields.filter(field => 
      params[field] === undefined || params[field] === null || params[field] === ''
    );
    
    if (missing.length > 0) {
      throw new BadRequestException(
        `Missing required fields: ${missing.join(', ')}`
      );
    }
  }

  /**
   * Validate entity exists and throw NotFoundException if not found
   */
  static validateEntityExists(entity: any, entityType: string, identifier: string): void {
    if (!entity) {
      throw new NotFoundException(`${entityType} with identifier '${identifier}' not found`);
    }
  }

  /**
   * Create standardized success response
   */
  static createSuccessResponse<T>(data: T, message?: string) {
    return {
      success: true,
      message: message || 'Operation completed successfully',
      data
    };
  }

  /**
   * Wrap async operations with standardized error handling
   */
  static async withErrorHandling<T>(
    operation: () => Promise<T>,
    context: ErrorContext,
    customMessage?: string
  ): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      this.handleServiceError(error, context, customMessage);
    }
  }
} 