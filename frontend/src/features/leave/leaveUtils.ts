import type { LeaveType } from '@/graphql/generated/graphql';
import { parseDate, toIsoDate } from '@/utils/format';

export const LEAVE_TYPES: { value: LeaveType; label: string; balance: boolean }[] = [
  { value: 'ANNUAL', label: 'Annual leave', balance: true },
  { value: 'SICK', label: 'Sick leave', balance: true },
  { value: 'PERSONAL', label: 'Personal leave', balance: true },
  { value: 'UNPAID', label: 'Unpaid leave', balance: false },
];

/**
 * Working days between two ISO dates (inclusive), excluding weekends and
 * holidays. Mirrors Drupal's BusinessDayCalculator for instant feedback;
 * the server value is authoritative.
 */
export function countWorkingDays(start: string, end: string, holidays: string[] = []): number {
  if (!start || !end || end < start) return 0;
  const skip = new Set(holidays);
  let days = 0;
  const current = parseDate(start);
  const last = parseDate(end);
  while (current <= last) {
    const day = current.getDay();
    if (day !== 0 && day !== 6 && !skip.has(toIsoDate(current))) days++;
    current.setDate(current.getDate() + 1);
  }
  return days;
}

/** Inclusive overlap test for date ranges. */
export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}
