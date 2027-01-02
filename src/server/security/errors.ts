export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
    public readonly code: string = 'INTERNAL_ERROR',
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message = 'Validation failed', details?: unknown) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(maxBytes: number) {
    super(`Request payload exceeds maximum size of ${maxBytes} bytes.`, 413, 'PAYLOAD_TOO_LARGE');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication is required to access this resource.') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action.') {
    super(message, 403, 'FORBIDDEN');
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Requested resource was not found.') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict detected.', details?: unknown) {
    super(message, 409, 'CONFLICT', details);
  }
}

export class DatabaseUnavailableError extends AppError {
  constructor(message = 'Database service is temporarily unavailable.') {
    super(message, 503, 'DATABASE_UNAVAILABLE');
  }
}

export class RateLimitError extends AppError {
  constructor(public readonly retryAfterSeconds: number, message = 'Too many requests. Please try again later.') {
    super(message, 429, 'RATE_LIMITED', { retryAfter: retryAfterSeconds });
  }
}
