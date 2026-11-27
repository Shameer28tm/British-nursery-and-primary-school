export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found.') {
    super(404, 'NOT_FOUND', message);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict detected.') {
    super(409, 'CONFLICT', message);
  }
}

export class ConfigurationError extends AppError {
  constructor(message = 'Required configuration or credentials are missing.') {
    super(503, 'CONFIGURATION_MISSING', message);
  }
}
