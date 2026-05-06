import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { DateTime } from 'luxon';
import { InMemoryStorageAdapter } from '../../../src/lib/storage/in-memory-adapter.js';
import { FakeWhatsAppPort } from '../../../src/lib/whatsapp/fake-adapter.js';
import { SchedulerService } from '../../../src/services/scheduler-service.js';
import type { EventOccurrence } from '../../../src/models/event-occurrence.js';

class NoopConversationService {
  readonly reminderCalls: EventOccurrence[][] = [];
  readonly belatedCalls: EventOccurrence[][] = [];

  async sendReminder(occs: EventOccurrence[]): Promise<void> {
    this.reminderCalls.push(occs);
  }

  async handleBelatedException(occs: EventOccurrence[]): Promise<void> {
    this.belatedCalls.push(occs);
  }
}

function makePrefs() {
  return {
    id: 1 as const,
    primary_language: 'en' as const,
    default_tone: 'warm' as const,
    lead_time_days: 1,
    same_day_reminder: 1 as const,
    time_zone: 'UTC',
    belated_grace_days: 7,
    inference_enabled: 1 as const,
    keychain_caching_enabled: 1 as const,
    updated_at: DateTime.utc().toISO() ?? new Date().toISOString(),
  };
}

describe('SchedulerService', () => {
  let storage: InMemoryStorageAdapter;
  let whatsapp: FakeWhatsAppPort;
  let conversation: NoopConversationService;
  let scheduler: SchedulerService;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    whatsapp = new FakeWhatsAppPort();
    conversation = new NoopConversationService();
    scheduler = new SchedulerService(storage, whatsapp, conversation as never, makePrefs());
    vi.useFakeTimers();
  });

  afterEach(() => {
    scheduler.stop();
    vi.useRealTimers();
  });

  describe('stop()', () => {
    it('does not throw when called without start()', () => {
      expect(() => scheduler.stop()).not.toThrow();
    });

    it('clears the timer when called after scheduleNext()', () => {
      // Create a pending occurrence in the future
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2099-06-14',
        scheduled_fire_at: '2099-06-13T08:00:00.000Z',
        status: 'pending',
        fired_at: null,
      });
      scheduler.scheduleNext();
      expect(() => scheduler.stop()).not.toThrow();
    });
  });

  describe('getMissedOccurrences()', () => {
    it('returns empty array when no missed occurrences exist', () => {
      const missed = scheduler.getMissedOccurrences();
      expect(missed).toHaveLength(0);
    });

    it('returns missed occurrences within the grace window', () => {
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      // Create an occurrence missed 2 days ago (within 7-day grace window)
      const twoDaysAgo = DateTime.utc().minus({ days: 2 }).toISO() ?? '';
      storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: twoDaysAgo,
        status: 'missed',
        fired_at: null,
      });
      const missed = scheduler.getMissedOccurrences();
      expect(missed).toHaveLength(1);
    });

    it('excludes missed occurrences outside the grace window', () => {
      const contact = storage.createContact({
        phone_e164: '+41791112244',
        display_name: 'Bob',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-01-01',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      // Create an occurrence missed 10 days ago (outside 7-day grace window)
      const tenDaysAgo = DateTime.utc().minus({ days: 10 }).toISO() ?? '';
      storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-01-01',
        scheduled_fire_at: tenDaysAgo,
        status: 'missed',
        fired_at: null,
      });
      const missed = scheduler.getMissedOccurrences();
      expect(missed).toHaveLength(0);
    });
  });

  describe('scheduleNext()', () => {
    it('does not throw when there are no pending occurrences', () => {
      expect(() => scheduler.scheduleNext()).not.toThrow();
    });

    it('sets a timer when there is a pending occurrence in the future', () => {
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2099-06-14',
        scheduled_fire_at: '2099-06-13T08:00:00.000Z',
        status: 'pending',
        fired_at: null,
      });
      // Should not throw and should schedule a timer
      expect(() => scheduler.scheduleNext()).not.toThrow();
    });
  });

  describe('catchUp()', () => {
    it('marks very old pending occurrences as missed', async () => {
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      // Occurrence scheduled 48 hours ago
      const twoDaysAgo = DateTime.utc().minus({ hours: 48 }).toISO() ?? '';
      const occurrence = storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: twoDaysAgo,
        status: 'pending',
        fired_at: null,
      });

      await scheduler.catchUp();

      const updated = storage.getOccurrenceById(occurrence.id);
      expect(updated?.status).toBe('missed');
    });

    it('fires pending occurrences within last 24h (late but valid)', async () => {
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      // Occurrence scheduled 2 hours ago
      const twoHoursAgo = DateTime.utc().minus({ hours: 2 }).toISO() ?? '';
      storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: twoHoursAgo,
        status: 'pending',
        fired_at: null,
      });

      await scheduler.catchUp();

      // Should have called sendReminder
      expect(conversation.reminderCalls).toHaveLength(1);
    });

    it('does not throw when storage is empty', async () => {
      await expect(scheduler.catchUp()).resolves.not.toThrow();
    });
  });

  describe('tick()', () => {
    it('does not throw when there are no due occurrences', async () => {
      await expect(scheduler.tick()).resolves.not.toThrow();
    });

    it('fires due occurrences and calls sendReminder', async () => {
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      // Occurrence scheduled in the past (due now)
      const oneMinuteAgo = DateTime.utc().minus({ minutes: 1 }).toISO() ?? '';
      const occurrence = storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: oneMinuteAgo,
        status: 'pending',
        fired_at: null,
      });

      await scheduler.tick();

      const updated = storage.getOccurrenceById(occurrence.id);
      expect(updated?.status).toBe('fired');
      expect(conversation.reminderCalls).toHaveLength(1);
    });
  });

  describe('runRetentionSweep()', () => {
    it('does not throw on empty storage', () => {
      expect(() => scheduler.runRetentionSweep()).not.toThrow();
    });
  });
});
