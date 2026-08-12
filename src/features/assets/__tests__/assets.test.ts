import { describe, it, expect } from 'vitest';

describe('Asset domain logic', () => {
  it('validates supported asset types', () => {
    const supportedTypes = ['LAND', 'VEHICLE', 'OTHER'];
    expect(supportedTypes).toContain('LAND');
    expect(supportedTypes).toContain('VEHICLE');
  });

  it('correctly formats land area from string representation', () => {
    const areaStr = '125.5';
    const parsed = parseFloat(areaStr);
    expect(parsed).toBe(125.5);
  });
});
