/**
 * API response envelope types.
 *
 * These types represent the standard HTTP response shapes used by all
 * NotaSys API Route Handlers.
 *
 * Per SYSTEM_ARCHITECTURE.md §10: all API responses use this envelope.
 */

// ─── Success envelope ────────────────────────────────────────────────────────

export type ApiResponse<T> = {
  data: T;
  meta?: ResponseMeta;
};

export type PaginatedResponse<T> = {
  data: T[];
  pagination: Pagination;
  meta?: ResponseMeta;
};

// ─── Error envelope ──────────────────────────────────────────────────────────

export type ApiErrorResponse = {
  error: {
    code: string;
    message: string;
    correlationId?: string;
    details?: Record<string, string[]>;
  };
};

// ─── Pagination ──────────────────────────────────────────────────────────────

export type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type PaginationParams = {
  page?: number;
  pageSize?: number;
};

// ─── Search / filter ─────────────────────────────────────────────────────────

export type SearchParams = {
  q?: string;
};

export type DateRangeParams = {
  from?: string; // ISO 8601 date string
  to?: string;
};

// ─── Response metadata ───────────────────────────────────────────────────────

export type ResponseMeta = {
  correlationId?: string;
  requestedAt?: string;
};
