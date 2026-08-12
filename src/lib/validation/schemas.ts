/**
 * Common Zod schema primitives for NotaSys v2.
 *
 * These are building blocks for feature-level Zod schemas.
 * Business entity schemas live in their feature module's schemas/ directory.
 */

import { z } from 'zod';

// ─── Primitive validators ─────────────────────────────────────────────────────

export const uuid = z.string().uuid('Invalid UUID format');

export const nonEmptyString = z.string().trim().min(1, 'This field is required');

/** ISO date string e.g. 2025-01-31 */
export const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

/** ISO datetime string */
export const datetimeString = z.string().datetime({ message: 'Invalid datetime format' });

/** Money amount — positive, max 2 decimal places */
export const moneyAmount = z
  .number()
  .nonnegative('Amount must be non-negative')
  .multipleOf(0.01, 'Amount must have at most 2 decimal places')
  .max(999_999_999_999_999.99, 'Amount exceeds maximum');

// ─── Pagination ───────────────────────────────────────────────────────────────

export const paginationParams = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// ─── Search ───────────────────────────────────────────────────────────────────

export const searchParams = z.object({
  q: z.string().optional(),
});

export const dateRangeParams = z.object({
  from: dateString.optional(),
  to: dateString.optional(),
});

// ─── Common filters ───────────────────────────────────────────────────────────

export const branchIdFilter = z.object({
  branchId: uuid.optional(),
});

// ─── Type exports ─────────────────────────────────────────────────────────────

export type PaginationParams = z.infer<typeof paginationParams>;
export type SearchParams = z.infer<typeof searchParams>;
export type DateRangeParams = z.infer<typeof dateRangeParams>;
