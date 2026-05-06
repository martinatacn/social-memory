import { DateTime } from 'luxon';
import type { StoragePort } from '../lib/storage/port.js';
import type { Event, CreateEventInput } from '../models/event.js';
import { parseOriginDate } from '../models/event.js';
import type { EventOccurrence } from '../models/event-occurrence.js';
import { nextOccurrence, scheduledFireAt } from '../lib/time/recurrence.js';

export { Event, CreateEventInput };
export { DateTime };

const VALID_CATEGORIES = new Set(['birthday', 'wedding_anniversary', 'child_birthday', 'other']);

export class EventService {
  private readonly storage: StoragePort;

  constructor(storage: StoragePort) {
    this.storage = storage;
  }

  /**
   * Add an event for a contact.
   * Validates category, parses origin date, checks uniqueness (contact_id, category, origin_date).
   */
  addEvent(input: CreateEventInput): Event {
    if (!VALID_CATEGORIES.has(input.category)) {
      throw new Error(
        `Invalid category: "${input.category}". Must be one of: ${[...VALID_CATEGORIES].join(', ')}`,
      );
    }

    // Parse origin date if not already normalized
    const parsed = parseOriginDate(input.origin_date);
    const normalizedInput: CreateEventInput = {
      ...input,
      origin_date: parsed.date,
      origin_year_known: parsed.yearKnown ? 1 : 0,
    };

    // Check uniqueness constraint
    const existing = this.storage
      .listEventsByContact(normalizedInput.contact_id)
      .find(
        (e) =>
          e.category === normalizedInput.category &&
          e.origin_date === normalizedInput.origin_date,
      );
    if (existing !== undefined) {
      throw new Error(
        `Event already exists for contact ${normalizedInput.contact_id}: ${normalizedInput.category} on ${normalizedInput.origin_date}`,
      );
    }

    return this.storage.createEvent(normalizedInput);
  }

  /**
   * Get all events for a contact.
   */
  getEventsForContact(contactId: number): Event[] {
    return this.storage.listEventsByContact(contactId);
  }

  /**
   * Update an event by id.
   */
  update(
    id: number,
    patch: Partial<Omit<Event, 'id' | 'contact_id' | 'created_at' | 'updated_at'>>,
  ): Event {
    const updated = this.storage.updateEvent(id, patch);
    if (updated === null) {
      throw new Error(`Event not found: ${id}`);
    }
    return updated;
  }

  /**
   * Delete an event by id.
   */
  delete(id: number): void {
    const deleted = this.storage.deleteEvent(id);
    if (!deleted) {
      throw new Error(`Event not found: ${id}`);
    }
  }

  /**
   * Get the next occurrence date and scheduled fire times for an event.
   */
  getNextOccurrence(
    event: Event,
    tz: string,
    fromDate?: DateTime,
  ): { occurrenceDate: string; scheduledFireAts: DateTime[] } {
    const occ = nextOccurrence(event.origin_date, tz, fromDate);
    const fireAts = scheduledFireAt(occ, 1, true);
    return {
      occurrenceDate: occ.toISODate() ?? occ.toFormat('yyyy-MM-dd'),
      scheduledFireAts: fireAts,
    };
  }

  /**
   * Create or return an existing pending occurrence for the next annual date of the event.
   */
  ensureOccurrenceForYear(
    event: Event,
    tz: string,
    leadTimeDays: number,
    sameDay: boolean,
  ): EventOccurrence {
    const occ = nextOccurrence(event.origin_date, tz);
    const occDate = occ.toISODate() ?? occ.toFormat('yyyy-MM-dd');

    const existing = this.storage.getOccurrenceByEventAndDate(event.id, occDate);
    if (existing !== null) {
      return existing;
    }

    const fireAts = scheduledFireAt(occ, leadTimeDays, sameDay);
    // Use the first fire time (lead-time day) as the scheduled_fire_at
    const firstFireAt = fireAts[0];
    if (firstFireAt === undefined) {
      throw new Error('No scheduled fire time computed');
    }

    return this.storage.createOccurrence({
      event_id: event.id,
      occurrence_date: occDate,
      scheduled_fire_at: firstFireAt.toUTC().toISO() ?? firstFireAt.toUTC().toFormat("yyyy-MM-dd'T'HH:mm:ss'Z'"),
      status: 'pending',
      fired_at: null,
    });
  }
}
