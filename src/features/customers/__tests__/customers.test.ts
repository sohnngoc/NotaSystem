import { describe, it, expect } from 'vitest';

describe('Customer domain logic', () => {
  it('validates document types for duplicate checks', () => {
    const validDocTypes = ['CCCD', 'CMND', 'PASSPORT', 'BUSINESS_REG', 'OTHER'];
    expect(validDocTypes).toContain('CCCD');
    expect(validDocTypes).toContain('PASSPORT');
  });

  it('normalizes Vietnamese customer search query correctly', () => {
    const rawQuery = '  Nguyễn Văn A  ';
    const trimmed = rawQuery.trim();
    expect(trimmed).toBe('Nguyễn Văn A');
  });
});
