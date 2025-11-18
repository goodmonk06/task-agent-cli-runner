import logger from './logger';

/**
 * Base error class for application errors
 */
export class AppError extends Error {
  constructor(
    public message: string,
    public code: string = 'APP_ERROR',
    public statusCode: number = 500,
    public details?: any
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Validation error
 */
export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, details);
  }
}

/**
 * Not found error
 */
export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string) {
    const message = identifier
      ? `${resource} with identifier '${identifier}' not found`
      : `${resource} not found`;
    super(message, 'NOT_FOUND', 404);
  }
}

/**
 * External service error (LLM providers, etc.)
 */
export class ExternalServiceError extends AppError {
  constructor(service: string, message: string, details?: any) {
    super(`${service} error: ${message}`, 'EXTERNAL_SERVICE_ERROR', 502, details);
  }
}

/**
 * Task execution error
 */
export class TaskExecutionError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 'TASK_EXECUTION_ERROR', 500, details);
  }
}

/**
 * Centralized error handler
 */
export function handleError(error: unknown): never {
  if (error instanceof AppError) {
    logger.error(`${error.code}: ${error.message}`, {
      code: error.code,
      statusCode: error.statusCode,
      details: error.details,
      stack: error.stack
    });
    throw error;
  }

  if (error instanceof Error) {
    logger.error(`Unexpected error: ${error.message}`, {
      stack: error.stack
    });
    throw new AppError(error.message, 'UNEXPECTED_ERROR', 500);
  }

  logger.error('Unknown error occurred', { error });
  throw new AppError('An unknown error occurred', 'UNKNOWN_ERROR', 500);
}

/**
 * Safe async error wrapper
 */
export function safeAsync<T>(
  fn: (...args: any[]) => Promise<T>
): (...args: any[]) => Promise<T> {
  return async (...args: any[]) => {
    try {
      return await fn(...args);
    } catch (error) {
      return handleError(error);
    }
  };
}
