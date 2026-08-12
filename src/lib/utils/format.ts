/**
 * Formatting utilities for NotaSys v2.
 *
 * All display formatting for money, dates, and numbers.
 * Per DOMAIN_MODEL.md §5: Money is always VND, always 2-decimal-place numeric.
 */

const VND_FORMATTER = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const NUMBER_FORMATTER = new Intl.NumberFormat('vi-VN');

const DATE_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const DATETIME_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

// ─── Money ────────────────────────────────────────────────────────────────────

/**
 * Formats a numeric amount as Vietnamese Dong.
 * @example formatMoney(1500000) → "1.500.000 ₫"
 */
export function formatMoney(amount: number): string {
  return VND_FORMATTER.format(amount);
}

/**
 * Formats a number with Vietnamese locale grouping separators.
 * @example formatNumber(1500000) → "1.500.000"
 */
export function formatNumber(value: number): string {
  return NUMBER_FORMATTER.format(value);
}

// ─── Dates ────────────────────────────────────────────────────────────────────

/**
 * Formats a Date or ISO string to Vietnamese date format dd/MM/yyyy.
 * @example formatDate(new Date('2025-01-31')) → "31/01/2025"
 */
export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (isNaN(date.getTime())) return '—';
  return DATE_FORMATTER.format(date);
}

/**
 * Formats a Date or ISO string to Vietnamese datetime format dd/MM/yyyy HH:mm.
 */
export function formatDatetime(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (isNaN(date.getTime())) return '—';
  return DATETIME_FORMATTER.format(date);
}

/**
 * Formats a date range for report filter display.
 * @example formatDateRange({ from: ..., to: ... }) → "01/01/2025 – 31/01/2025"
 */
export function formatDateRange(range: { from: Date | string; to: Date | string }): string {
  return `${formatDate(range.from)} – ${formatDate(range.to)}`;
}
