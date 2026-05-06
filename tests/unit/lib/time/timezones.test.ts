import { describe, it, expect } from 'vitest';
import { DateTime } from 'luxon';
import {
  getSystemTimezone,
  validateTimezone,
  toLocalDate,
} from '../../../../src/lib/time/timezones.js';

describe('getSystemTimezone', () => {
  it('returns a non-empty string', () => {
    const tz = getSystemTimezone();
    expect(typeof tz).toBe('string');
    expect(tz.length).toBeGreaterThan(0);
  });

  it('returns a string that looks like a valid IANA timezone (contains a letter)', () => {
    const tz = getSystemTimezone();
    expect(/[A-Za-z]/.test(tz)).toBe(true);
  });
});

describe('validateTimezone', () => {
  it('accepts "Europe/Zurich"', () => {
    expect(validateTimezone('Europe/Zurich')).toBe(true);
  });

  it('accepts "UTC"', () => {
    expect(validateTimezone('UTC')).toBe(true);
  });

  it('accepts "America/New_York"', () => {
    expect(validateTimezone('America/New_York')).toBe(true);
  });

  it('accepts "Asia/Tokyo"', () => {
    expect(validateTimezone('Asia/Tokyo')).toBe(true);
  });

  it('rejects "Invalid/Timezone"', () => {
    expect(validateTimezone('Invalid/Timezone')).toBe(false);
  });

  it('rejects an empty string', () => {
    expect(validateTimezone('')).toBe(false);
  });

  it('rejects a random string', () => {
    expect(validateTimezone('not-a-tz')).toBe(false);
  });
});

describe('toLocalDate', () => {
  it('parses a UTC ISO string and returns a Luxon DateTime in the given timezone', () => {
    const utcIso = '2026-06-14T10:30:00.000Z';
    const result = toLocalDate(utcIso, 'Europe/Zurich');
    expect(result).toBeInstanceOf(DateTime);
    expect(result.isValid).toBe(true);
    expect(result.zoneName).toBe('Europe/Zurich');
  });

  it('adjusts the hour correctly for timezone offset', () => {
    // UTC 00:00 in UTC+2 (Europe/Zurich summer time) should be 02:00
    const utcIso = '2026-06-14T00:00:00.000Z';
    const result = toLocalDate(utcIso, 'Europe/Zurich');
    // Europe/Zurich is UTC+2 in summer
    expect(result.hour).toBe(2);
    expect(result.day).toBe(14);
  });

  it('returns a DateTime with UTC zone when given UTC as tz', () => {
    const utcIso = '2026-01-15T12:00:00.000Z';
    const result = toLocalDate(utcIso, 'UTC');
    expect(result.zoneName).toBe('UTC');
    expect(result.hour).toBe(12);
    expect(result.day).toBe(15);
  });

  it('preserves the date correctly across date boundaries', () => {
    // UTC 23:00 should be next day in UTC+2
    const utcIso = '2026-06-14T23:00:00.000Z';
    const result = toLocalDate(utcIso, 'Europe/Zurich');
    expect(result.day).toBe(15);
  });
});
