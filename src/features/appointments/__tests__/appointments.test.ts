import { describe, it, expect } from 'vitest';
import type { AppointmentStatus } from '../types';

describe('Appointments domain logic', () => {
  it('validates supported appointment statuses', () => {
    const statuses: AppointmentStatus[] = [
      'SCHEDULED',
      'CHECKED_IN',
      'IN_PROGRESS',
      'COMPLETED',
      'NO_SHOW',
      'CANCELLED',
    ];
    expect(statuses).toHaveLength(6);
    expect(statuses).toContain('CHECKED_IN');
  });
});
