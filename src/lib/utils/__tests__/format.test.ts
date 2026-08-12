import { describe, it, expect } from 'vitest';
import { formatMoney, formatNumber, formatDate, formatDateRange } from '../format';

describe('formatMoney', () => {
  it('formats VND amounts with Vietnamese locale', () => {
    const result = formatMoney(1500000);
    expect(result).toContain('1.500.000');
    expect(result).toContain('₫');
  });

  it('formats zero', () => {
    expect(formatMoney(0)).toContain('0');
  });

  it('formats large amounts', () => {
    const result = formatMoney(1_000_000_000);
    expect(result).toContain('1.000.000.000');
  });
});

describe('formatNumber', () => {
  it('formats numbers with Vietnamese locale separators', () => {
    expect(formatNumber(1500000)).toBe('1.500.000');
  });

  it('formats zero', () => {
    expect(formatNumber(0)).toBe('0');
  });
});

describe('formatDate', () => {
  it('formats a Date object to Vietnamese date format', () => {
    const date = new Date('2025-01-31T00:00:00Z');
    const result = formatDate(date);
    expect(result).toContain('2025');
    expect(result).toContain('01');
    expect(result).toContain('31');
  });

  it('returns em dash for null', () => {
    expect(formatDate(null)).toBe('—');
  });

  it('returns em dash for undefined', () => {
    expect(formatDate(undefined)).toBe('—');
  });

  it('returns em dash for invalid date string', () => {
    expect(formatDate('not-a-date')).toBe('—');
  });
});

describe('formatDateRange', () => {
  it('formats a date range with en-dash separator', () => {
    const result = formatDateRange({
      from: new Date('2025-01-01T00:00:00Z'),
      to: new Date('2025-01-31T00:00:00Z'),
    });
    expect(result).toContain('–');
    expect(result).toContain('2025');
  });
});
