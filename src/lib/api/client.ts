import type { ApiResponse, ApiErrorResponse } from '@/types/api';
import { AppError, InternalError } from './errors';
import { generateCorrelationId } from '@/lib/utils/correlation';

/**
 * Typed API client for internal fetch calls within Next.js App Router.
 *
 * Wraps fetch with:
 * - Standard envelope parsing (ApiResponse<T>)
 * - AppError deserialization
 * - Correlation ID propagation
 */

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: Record<string, unknown>;
  correlationId?: string;
};

export async function apiClient<T>(
  url: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const correlationId = options.correlationId ?? generateCorrelationId();
  // Destructure body and remove correlationId so it doesn't end up in fetch options
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { body, correlationId: _omit, ...init } = options;

  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-correlation-id': correlationId,
      ...options.headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorPayload: ApiErrorResponse = await response.json().catch(() => ({
      error: {
        code: 'UNKNOWN_ERROR',
        message: `HTTP ${response.status}`,
        correlationId,
      },
    }));

    throw new ApiResponseError(
      errorPayload.error.message,
      errorPayload.error.code,
      response.status,
      correlationId
    );
  }

  return response.json() as Promise<ApiResponse<T>>;
}

/**
 * Error thrown when the API returns a non-2xx response.
 * Distinct from AppError — this is a client-side fetch error.
 */
export class ApiResponseError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly httpStatus: number,
    public readonly correlationId: string
  ) {
    super(message);
    this.name = 'ApiResponseError';
    Object.setPrototypeOf(this, ApiResponseError.prototype);
  }
}

/**
 * Helper: translate an AppError to a NextResponse-compatible JSON body.
 * For use in Route Handlers.
 */
export function errorResponse(
  error: unknown,
  fallbackCorrelationId?: string
): { body: ApiErrorResponse; status: number } {
  const correlationId = fallbackCorrelationId ?? generateCorrelationId();

  if (error instanceof AppError) {
    return {
      body: {
        error: {
          code: error.code,
          message: error.message,
          correlationId,
          ...(error.details && { details: error.details }),
        },
      },
      status: error.httpStatus,
    };
  }

  // Unknown error — do not leak internals
  const internal = new InternalError(undefined, correlationId);
  return {
    body: {
      error: {
        code: internal.code,
        message: internal.message,
        correlationId,
      },
    },
    status: internal.httpStatus,
  };
}
