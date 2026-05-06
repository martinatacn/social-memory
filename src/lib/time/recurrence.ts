import { DateTime } from 'luxon';

export function isLeapDay(date: string): boolean {
  const parts = date.split('-');
  return parts[1] === '02' && parts[2] === '29';
}

export function nextOccurrence(
  originDate: string,
  tz: string,
  fromDate?: DateTime,
): DateTime {
  const base = fromDate ?? DateTime.now().setZone(tz).startOf('day');
  const parts = originDate.split('-');
  const originMonth = parseInt(parts[1] ?? '1', 10);
  const originDay = parseInt(parts[2] ?? '1', 10);

  const isLeap = isLeapDay(originDate);

  function buildOccurrence(year: number): DateTime {
    if (isLeap) {
      const candidate = DateTime.fromObject({ year, month: 2, day: 29 }, { zone: tz });
      if (candidate.isValid) {
        return candidate;
      }
      return DateTime.fromObject({ year, month: 2, day: 28 }, { zone: tz });
    }
    return DateTime.fromObject({ year, month: originMonth, day: originDay }, { zone: tz });
  }

  let candidate = buildOccurrence(base.year);

  if (candidate < base) {
    candidate = buildOccurrence(base.year + 1);
  }

  return candidate;
}

export function scheduledFireAt(
  occurrenceDate: DateTime,
  leadTimeDays: number,
  sameDay: boolean,
): DateTime[] {
  const tz = occurrenceDate.zoneName ?? 'utc';
  const results: DateTime[] = [];

  const leadDay = occurrenceDate
    .minus({ days: leadTimeDays })
    .setZone(tz)
    .set({ hour: 9, minute: 0, second: 0, millisecond: 0 });

  results.push(leadDay);

  if (sameDay) {
    const sameDayFire = occurrenceDate
      .setZone(tz)
      .set({ hour: 9, minute: 0, second: 0, millisecond: 0 });
    results.push(sameDayFire);
  }

  return results;
}
