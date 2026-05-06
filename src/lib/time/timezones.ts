import { DateTime } from 'luxon';

export function getSystemTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function validateTimezone(tz: string): boolean {
  try {
    const dt = DateTime.now().setZone(tz);
    return dt.isValid && dt.zoneName !== null;
  } catch {
    return false;
  }
}

export function toLocalDate(utcIso: string, tz: string): DateTime {
  return DateTime.fromISO(utcIso, { zone: 'utc' }).setZone(tz);
}
