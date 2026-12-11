import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDate, humanize, initials, parseDate, roleLabel, toIsoDate } from './format';

describe('format', () => {
  it('parses ISO dates as local dates (no timezone shift)', () => {
    const d = parseDate('2027-01-01');
    expect(d.getFullYear()).toBe(2027);
    expect(d.getMonth()).toBe(0);
    expect(d.getDate()).toBe(1);
    expect(toIsoDate(d)).toBe('2027-01-01');
  });

  it('formats values for display', () => {
    expect(formatDate('2026-12-25')).toBe('Dec 25, 2026');
    expect(formatDate(null)).toBe('—');
    expect(formatCurrency(98000)).toBe('$98,000');
    expect(initials('Wei Nguyen')).toBe('WN');
    expect(humanize('ON_LEAVE')).toBe('On leave');
    expect(roleLabel('hr_admin')).toBe('HR Administrator');
  });
});
