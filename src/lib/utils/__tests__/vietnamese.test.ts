import { describe, it, expect } from 'vitest';
import { normalizeVietnamese, vietnameseIncludes } from '../vietnamese';

describe('normalizeVietnamese', () => {
  it('strips diacritics from Vietnamese names', () => {
    expect(normalizeVietnamese('Nguyễn Văn An')).toBe('nguyen van an');
    expect(normalizeVietnamese('Trần Thị Bích')).toBe('tran thi bich');
    expect(normalizeVietnamese('Lê Hoàng Long')).toBe('le hoang long');
  });

  it('handles đ and Đ correctly', () => {
    expect(normalizeVietnamese('Đỗ Văn Đức')).toBe('do van duc');
    expect(normalizeVietnamese('đường')).toBe('duong');
  });

  it('lowercases the result', () => {
    expect(normalizeVietnamese('NGUYEN')).toBe('nguyen');
  });

  it('trims leading/trailing whitespace', () => {
    expect(normalizeVietnamese('  An  ')).toBe('an');
  });

  it('normalizes internal whitespace', () => {
    expect(normalizeVietnamese('Nguyen  Van  An')).toBe('nguyen van an');
  });

  it('handles empty string', () => {
    expect(normalizeVietnamese('')).toBe('');
  });

  it('passes through ASCII unchanged (except lowercase)', () => {
    expect(normalizeVietnamese('ABC123')).toBe('abc123');
  });
});

describe('vietnameseIncludes', () => {
  it('returns true when normalized needle is in normalized haystack', () => {
    expect(vietnameseIncludes('Nguyễn Văn An', 'nguyen')).toBe(true);
    expect(vietnameseIncludes('Trần Thị Bích', 'Tran')).toBe(true);
  });

  it('returns false when needle is not in haystack', () => {
    expect(vietnameseIncludes('Nguyễn Văn An', 'Trần')).toBe(false);
  });

  it('returns true for empty needle', () => {
    expect(vietnameseIncludes('Nguyễn', '')).toBe(true);
  });
});
