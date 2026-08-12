import { describe, it, expect } from 'vitest';
import { generateCorrelationId } from '../correlation';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('generateCorrelationId', () => {
  it('generates a valid UUID v4', () => {
    const id = generateCorrelationId();
    expect(id).toMatch(UUID_PATTERN);
  });

  it('generates unique IDs on each call', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateCorrelationId()));
    expect(ids.size).toBe(100);
  });

  it('returns a string', () => {
    expect(typeof generateCorrelationId()).toBe('string');
  });
});
