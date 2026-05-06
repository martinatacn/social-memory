import { describe, it, expect } from 'vitest';
import { DateTime } from 'luxon';
import { nextOccurrence } from '../../../../src/lib/time/recurrence.js';

const TZ = 'Europe/Zurich';

describe('nextOccurrence', () => {
  it('returns Feb 28 for a Feb-29 birthday in a non-leap year', () => {
    // 2023 is not a leap year
    const from = DateTime.fromISO('2023-01-01', { zone: TZ });
    const result = nextOccurrence('2000-02-29', TZ, from);
    expect(result.month).toBe(2);
    expect(result.day).toBe(28);
    expect(result.year).toBe(2023);
  });

  it('returns Feb 29 for a Feb-29 birthday in a leap year', () => {
    // 2024 is a leap year
    const from = DateTime.fromISO('2024-01-01', { zone: TZ });
    const result = nextOccurrence('2000-02-29', TZ, from);
    expect(result.month).toBe(2);
    expect(result.day).toBe(29);
    expect(result.year).toBe(2024);
  });

  it('returns the correct date for an annual recurrence on a normal date', () => {
    const from = DateTime.fromISO('2026-01-01', { zone: TZ });
    const result = nextOccurrence('1990-06-14', TZ, from);
    expect(result.year).toBe(2026);
    expect(result.month).toBe(6);
    expect(result.day).toBe(14);
  });

  it('advances to next year if the date has already passed this year', () => {
    // fromDate is after June 14, so it should give 2027-06-14
    const from = DateTime.fromISO('2026-06-15', { zone: TZ });
    const result = nextOccurrence('1990-06-14', TZ, from);
    expect(result.year).toBe(2027);
    expect(result.month).toBe(6);
    expect(result.day).toBe(14);
  });

  it('returns today if fromDate equals the occurrence date', () => {
    const from = DateTime.fromISO('2026-06-14', { zone: TZ });
    const result = nextOccurrence('1990-06-14', TZ, from);
    expect(result.year).toBe(2026);
    expect(result.month).toBe(6);
    expect(result.day).toBe(14);
  });

  it('handles Feb-29 birthday in the year following a leap year (non-leap)', () => {
    // 2025 is not a leap year — should return Feb 28
    const from = DateTime.fromISO('2025-01-01', { zone: TZ });
    const result = nextOccurrence('2000-02-29', TZ, from);
    expect(result.month).toBe(2);
    expect(result.day).toBe(28);
    expect(result.year).toBe(2025);
  });
});
