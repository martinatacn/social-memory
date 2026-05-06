import { describe, it, expect, beforeEach } from 'vitest';
import { DateTime } from 'luxon';
import { InMemoryStorageAdapter } from '../../../src/lib/storage/in-memory-adapter.js';
import { EventService } from '../../../src/services/event-service.js';
import type { Contact } from '../../../src/lib/storage/port.js';
import type { Event } from '../../../src/models/event.js';

function makeContactInput() {
  return {
    phone_e164: '+41791112233',
    display_name: 'Alice',
    relationship: 'friend' as const,
    tone_override: null,
    language_override: null,
  };
}

function makeEventInput(contactId: number, overrides: Partial<Parameters<EventService['addEvent']>[0]> = {}) {
  return {
    contact_id: contactId,
    category: 'birthday' as const,
    origin_date: '1990-06-14',
    origin_year_known: 1 as const,
    recurrence: 'annual' as const,
    notes: null,
    inferred: 0 as const,
    ...overrides,
  };
}

describe('EventService', () => {
  let storage: InMemoryStorageAdapter;
  let service: EventService;
  let contact: Contact;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    service = new EventService(storage);
    contact = storage.createContact(makeContactInput());
  });

  describe('addEvent()', () => {
    it('creates an event and returns it with an id', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      expect(event.id).toBeGreaterThan(0);
      expect(event.category).toBe('birthday');
      expect(event.contact_id).toBe(contact.id);
    });

    it('parses MM-DD origin_date and sets yearKnown to 0', () => {
      const event = service.addEvent(makeEventInput(contact.id, { origin_date: '06-14' }));
      expect(event.origin_year_known).toBe(0);
      expect(event.origin_date).toBe('2000-06-14');
    });

    it('parses YYYY-MM-DD origin_date and sets yearKnown to 1', () => {
      const event = service.addEvent(makeEventInput(contact.id, { origin_date: '1990-06-14' }));
      expect(event.origin_year_known).toBe(1);
      expect(event.origin_date).toBe('1990-06-14');
    });

    it('throws on invalid category', () => {
      expect(() =>
        service.addEvent(makeEventInput(contact.id, { category: 'invalid' as never }))
      ).toThrow('Invalid category');
    });

    it('throws on duplicate event (same contact, category, date)', () => {
      service.addEvent(makeEventInput(contact.id));
      expect(() => service.addEvent(makeEventInput(contact.id))).toThrow('Event already exists');
    });

    it('allows the same category on different contacts', () => {
      const contact2 = storage.createContact({
        ...makeContactInput(),
        phone_e164: '+41791112244',
        display_name: 'Bob',
      });
      service.addEvent(makeEventInput(contact.id));
      const event2 = service.addEvent(makeEventInput(contact2.id));
      expect(event2.contact_id).toBe(contact2.id);
    });

    it('allows different categories for the same contact', () => {
      service.addEvent(makeEventInput(contact.id, { category: 'birthday' }));
      const event2 = service.addEvent(
        makeEventInput(contact.id, { category: 'wedding_anniversary', origin_date: '2015-09-01' }),
      );
      expect(event2.category).toBe('wedding_anniversary');
    });
  });

  describe('getEventsForContact()', () => {
    it('returns events belonging to the contact', () => {
      service.addEvent(makeEventInput(contact.id));
      const events = service.getEventsForContact(contact.id);
      expect(events).toHaveLength(1);
    });

    it('returns empty array when contact has no events', () => {
      expect(service.getEventsForContact(contact.id)).toHaveLength(0);
    });

    it('does not return events belonging to another contact', () => {
      const contact2 = storage.createContact({
        ...makeContactInput(),
        phone_e164: '+41791112244',
        display_name: 'Bob',
      });
      service.addEvent(makeEventInput(contact2.id));
      expect(service.getEventsForContact(contact.id)).toHaveLength(0);
    });
  });

  describe('update()', () => {
    it('changes the category of an event', () => {
      const event = service.addEvent(makeEventInput(contact.id, { category: 'birthday', origin_date: '1990-06-14' }));
      const updated = service.update(event.id, { category: 'other' });
      expect(updated.category).toBe('other');
    });

    it('throws when updating a non-existent event', () => {
      expect(() => service.update(9999, { category: 'other' })).toThrow('Event not found');
    });
  });

  describe('delete()', () => {
    it('removes an event', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      service.delete(event.id);
      expect(service.getEventsForContact(contact.id)).toHaveLength(0);
    });

    it('throws when deleting a non-existent event', () => {
      expect(() => service.delete(9999)).toThrow('Event not found');
    });
  });

  describe('getNextOccurrence()', () => {
    it('returns a future date string', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      const result = service.getNextOccurrence(event, 'UTC');
      // The result should be a valid date string
      expect(result.occurrenceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      // The occurrence should be in the future or at least this year
      const now = DateTime.utc();
      const occ = DateTime.fromISO(result.occurrenceDate, { zone: 'UTC' });
      expect(occ.year).toBeGreaterThanOrEqual(now.year);
    });

    it('returns an array of scheduledFireAts', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      const result = service.getNextOccurrence(event, 'UTC');
      expect(Array.isArray(result.scheduledFireAts)).toBe(true);
      expect(result.scheduledFireAts.length).toBeGreaterThan(0);
    });

    it('accepts an optional fromDate parameter', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      const from = DateTime.fromISO('2030-01-01', { zone: 'UTC' });
      const result = service.getNextOccurrence(event, 'UTC', from);
      const occ = DateTime.fromISO(result.occurrenceDate, { zone: 'UTC' });
      expect(occ.year).toBeGreaterThanOrEqual(2030);
    });
  });

  describe('ensureOccurrenceForYear()', () => {
    it('creates a pending occurrence', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      const occurrence = service.ensureOccurrenceForYear(event, 'UTC', 1, true);
      expect(occurrence.status).toBe('pending');
      expect(occurrence.event_id).toBe(event.id);
      expect(occurrence.id).toBeGreaterThan(0);
    });

    it('returns the same occurrence if called twice (idempotent)', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      const occ1 = service.ensureOccurrenceForYear(event, 'UTC', 1, true);
      const occ2 = service.ensureOccurrenceForYear(event, 'UTC', 1, true);
      expect(occ1.id).toBe(occ2.id);
    });

    it('occurrence_date is a valid date string', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      const occurrence = service.ensureOccurrenceForYear(event, 'UTC', 1, true);
      expect(occurrence.occurrence_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('scheduled_fire_at is a valid ISO string', () => {
      const event = service.addEvent(makeEventInput(contact.id));
      const occurrence = service.ensureOccurrenceForYear(event, 'UTC', 1, true);
      const dt = DateTime.fromISO(occurrence.scheduled_fire_at);
      expect(dt.isValid).toBe(true);
    });

    it('works with an event without known year', () => {
      const event = service.addEvent(makeEventInput(contact.id, { origin_date: '06-14' }));
      const occurrence = service.ensureOccurrenceForYear(event, 'UTC', 1, false);
      expect(occurrence.status).toBe('pending');
    });
  });
});
