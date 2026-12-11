import { describe, expect, it } from 'vitest';
import { countWorkingDays, rangesOverlap } from './leaveUtils';
import { leaveRequestSchema } from './leaveSchema';

describe('countWorkingDays', () => {
  it('counts weekdays inclusively', () => {
    // Mon 2027-01-11 .. Fri 2027-01-15
    expect(countWorkingDays('2027-01-11', '2027-01-15')).toBe(5);
  });

  it('skips weekends and holidays', () => {
    // Fri 2026-12-25 (holiday) .. Tue 2026-12-29
    expect(countWorkingDays('2026-12-25', '2026-12-29', ['2026-12-25'])).toBe(2);
  });

  it('returns 0 for invalid ranges', () => {
    expect(countWorkingDays('2027-01-15', '2027-01-11')).toBe(0);
    expect(countWorkingDays('', '2027-01-11')).toBe(0);
  });
});

describe('rangesOverlap', () => {
  it('detects inclusive overlap', () => {
    expect(rangesOverlap('2027-01-11', '2027-01-15', '2027-01-15', '2027-01-20')).toBe(true);
    expect(rangesOverlap('2027-01-11', '2027-01-15', '2027-01-16', '2027-01-20')).toBe(false);
  });
});

describe('leaveRequestSchema', () => {
  it('rejects an end date before the start date', () => {
    const result = leaveRequestSchema.safeParse({
      leaveType: 'ANNUAL',
      startDate: '2027-01-15',
      endDate: '2027-01-11',
      reason: '',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toMatch(/End date/);
  });

  it('rejects requests spanning two calendar years', () => {
    const result = leaveRequestSchema.safeParse({
      leaveType: 'ANNUAL',
      startDate: '2026-12-30',
      endDate: '2027-01-02',
      reason: '',
    });
    expect(result.success).toBe(false);
  });

  it('accepts a valid request', () => {
    expect(
      leaveRequestSchema.safeParse({
        leaveType: 'SICK',
        startDate: '2027-01-11',
        endDate: '2027-01-11',
        reason: 'Flu',
      }).success,
    ).toBe(true);
  });
});
