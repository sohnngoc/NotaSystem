/**
 * Generates a UUID v4 correlation ID for request tracing.
 *
 * Correlation IDs are attached to:
 * - Every incoming HTTP request (middleware)
 * - Every AppError instance
 * - Every API response (x-correlation-id header, response envelope)
 * - Every audit log entry
 *
 * Per SYSTEM_ARCHITECTURE.md §7.3 — Observability.
 */
export function generateCorrelationId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
