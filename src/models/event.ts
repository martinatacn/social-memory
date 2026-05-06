import type { EventCategory } from '../i18n/types.js';
import type { Recurrence } from '../lib/storage/port.js';

export type { EventCategory };

export interface Event {
  id: number;
  contact_id: number;
  category: EventCategory;
  origin_date: string;
  origin_year_known: 0 | 1;
  recurrence: Recurrence;
  notes: string | null;
  inferred: 0 | 1;
  created_at: string;
  updated_at: string;
}

export type CreateEventInput = Omit<Event, 'id' | 'created_at' | 'updated_at'>;

/**
 * Parses an origin date string.
 * Accepts 'YYYY-MM-DD' (yearKnown = true) or 'MM-DD' (yearKnown = false, year = 2000 as placeholder).
 * Returns { date: 'YYYY-MM-DD', yearKnown: boolean }.
 * Throws on unrecognised format.
 */
export function parseOriginDate(input: string): { date: string; yearKnown: boolean } {
  const fullDate = /^(\d{4})-(\d{2})-(\d{2})$/;
  const monthDay = /^(\d{2})-(\d{2})$/;

  const fullMatch = fullDate.exec(input);
  if (fullMatch !== null) {
    return { date: input, yearKnown: true };
  }

  const mdMatch = monthDay.exec(input);
  if (mdMatch !== null) {
    const month = mdMatch[1] as string;
    const day = mdMatch[2] as string;
    return { date: `2000-${month}-${day}`, yearKnown: false };
  }

  throw new Error(`Unrecognised date format: "${input}". Use YYYY-MM-DD or MM-DD.`);
}
