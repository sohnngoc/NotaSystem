import { describe, it, expect } from 'vitest';
import {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  BusinessRuleError,
  InternalError,
  isAppError,
} from '../errors';

describe('AppError subclasses', () => {
  it('ValidationError has correct code and status', () => {
    const e = new ValidationError('Invalid input');
    expect(e.code).toBe('VALIDATION_ERROR');
    expect(e.httpStatus).toBe(400);
    expect(e instanceof AppError).toBe(true);
    expect(e instanceof ValidationError).toBe(true);
  });

  it('AuthenticationError has correct code and status', () => {
    const e = new AuthenticationError();
    expect(e.code).toBe('AUTHENTICATION_ERROR');
    expect(e.httpStatus).toBe(401);
  });

  it('AuthorizationError has correct code and status', () => {
    const e = new AuthorizationError('Forbidden', 'dossier.create');
    expect(e.code).toBe('AUTHORIZATION_ERROR');
    expect(e.httpStatus).toBe(403);
    expect(e.requiredPermission).toBe('dossier.create');
  });

  it('NotFoundError has correct code and status', () => {
    const e = new NotFoundError('Dossier', 'abc-123');
    expect(e.code).toBe('NOT_FOUND');
    expect(e.httpStatus).toBe(404);
    expect(e.message).toContain('abc-123');
  });

  it('ConflictError has correct code and status', () => {
    const e = new ConflictError('Duplicate code');
    expect(e.code).toBe('CONFLICT');
    expect(e.httpStatus).toBe(409);
  });

  it('BusinessRuleError has correct code and status', () => {
    const e = new BusinessRuleError('Invalid transition', 'guard_checklist_complete');
    expect(e.code).toBe('BUSINESS_RULE_VIOLATION');
    expect(e.httpStatus).toBe(422);
    expect(e.rule).toBe('guard_checklist_complete');
  });

  it('InternalError has correct code and status', () => {
    const e = new InternalError();
    expect(e.code).toBe('INTERNAL_ERROR');
    expect(e.httpStatus).toBe(500);
  });
});

describe('AppError.toJSON', () => {
  it('serializes to the API error envelope shape', () => {
    const e = new ValidationError('Bad input', { email: ['Invalid format'] }, 'corr-123');
    const json = e.toJSON();
    expect(json.error.code).toBe('VALIDATION_ERROR');
    expect(json.error.message).toBe('Bad input');
    expect(json.error.correlationId).toBe('corr-123');
    expect(json.error.details).toEqual({ email: ['Invalid format'] });
  });
});

describe('isAppError', () => {
  it('returns true for AppError instances', () => {
    expect(isAppError(new ValidationError('test'))).toBe(true);
    expect(isAppError(new InternalError())).toBe(true);
  });

  it('returns false for non-AppError values', () => {
    expect(isAppError(new Error('generic'))).toBe(false);
    expect(isAppError('string')).toBe(false);
    expect(isAppError(null)).toBe(false);
  });
});
