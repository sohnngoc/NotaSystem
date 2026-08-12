/**
 * AppError hierarchy for NotaSys v2.
 *
 * All application errors extend AppError. Services throw typed errors;
 * API Route Handlers catch and translate to HTTP responses.
 *
 * Per SYSTEM_ARCHITECTURE.md §7 — Error Handling.
 */

// ─── Base error ───────────────────────────────────────────────────────────────

export abstract class AppError extends Error {
  abstract readonly code: string;
  abstract readonly httpStatus: number;

  constructor(
    message: string,
    public readonly correlationId?: string,
    public readonly details?: Record<string, string[]>
  ) {
    super(message);
    this.name = this.constructor.name;
    // Ensure proper prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.correlationId && { correlationId: this.correlationId }),
        ...(this.details && { details: this.details }),
      },
    };
  }
}

// ─── Validation error (400) ───────────────────────────────────────────────────

export class ValidationError extends AppError {
  readonly code = 'VALIDATION_ERROR';
  readonly httpStatus = 400;

  constructor(
    message: string,
    public readonly fields?: Record<string, string[]>,
    correlationId?: string
  ) {
    super(message, correlationId, fields);
  }
}

// ─── Authentication error (401) ───────────────────────────────────────────────

export class AuthenticationError extends AppError {
  readonly code = 'AUTHENTICATION_ERROR';
  readonly httpStatus = 401;

  constructor(message = 'Authentication required', correlationId?: string) {
    super(message, correlationId);
  }
}

// ─── Authorization error (403) ────────────────────────────────────────────────

export class AuthorizationError extends AppError {
  readonly code = 'AUTHORIZATION_ERROR';
  readonly httpStatus = 403;

  constructor(
    message = 'Insufficient permissions',
    public readonly requiredPermission?: string,
    correlationId?: string
  ) {
    super(message, correlationId);
  }
}

// ─── Not found error (404) ────────────────────────────────────────────────────

export class NotFoundError extends AppError {
  readonly code = 'NOT_FOUND';
  readonly httpStatus = 404;

  constructor(entity: string, id?: string, correlationId?: string) {
    super(id ? `${entity} not found: ${id}` : `${entity} not found`, correlationId);
  }
}

// ─── Conflict error (409) ─────────────────────────────────────────────────────

export class ConflictError extends AppError {
  readonly code = 'CONFLICT';
  readonly httpStatus = 409;

  constructor(message: string, correlationId?: string) {
    super(message, correlationId);
  }
}

// ─── Business rule violation (422) ────────────────────────────────────────────

export class BusinessRuleError extends AppError {
  readonly code = 'BUSINESS_RULE_VIOLATION';
  readonly httpStatus = 422;

  constructor(
    message: string,
    public readonly rule?: string,
    correlationId?: string
  ) {
    super(message, correlationId);
  }
}

// ─── Internal / unexpected error (500) ────────────────────────────────────────

export class InternalError extends AppError {
  readonly code = 'INTERNAL_ERROR';
  readonly httpStatus = 500;

  constructor(message = 'An unexpected error occurred', correlationId?: string) {
    super(message, correlationId);
  }
}

// ─── Type guard ───────────────────────────────────────────────────────────────

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
