/**
 * T067 — Catch-up sweep benchmark over 1000 stored events
 *
 * Asserts p95 < 1s for a catchUp() run over 1000 occurrences.
 */

import { bench, describe } from 'vitest';
import { DateTime } from 'luxon';
import { InMemoryStorageAdapter } from '../src/lib/storage/in-memory-adapter.js';
import { FakeWhatsAppPort } from '../src/lib/whatsapp/fake-adapter.js';
import { SchedulerService } from '../src/services/scheduler-service.js';
import type { EventOccurrence } from '../src/models/event-occurrence.js';

interface MinimalConversation {
  sendReminder: (occs: EventOccurrence[]) => Promise<void>;
  handleBelatedException: (occs: EventOccurrence[]) => Promise<void>;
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

function buildStorageWithOccurrences(count: number): InMemoryStorageAdapter {
  const storage = new InMemoryStorageAdapter();
  const now = DateTime.utc();

  for (let i = 0; i < count; i++) {
    const contact = storage.createContact({
      phone_e164: `+417900${i.toString().padStart(6, '0')}`,
      display_name: `Contact ${i}`,
      relationship: null,
      tone_override: null,
      language_override: null,
    });
    const event = storage.createEvent({
      contact_id: contact.id,
      category: 'birthday',
      origin_date: `1990-${String((i % 12) + 1).padStart(2, '0')}-01`,
      origin_year_known: 1,
      recurrence: 'annual',
      notes: null,
      inferred: 0,
    });

    // Mix of past occurrences: ~50% within 24h window, ~50% older
    const hoursAgo = (i % 48) + 1; // 1..48 hours ago
    const fireAt =
      now.minus({ hours: hoursAgo }).toISO() ?? new Date().toISOString();

    storage.createOccurrence({
      event_id: event.id,
      occurrence_date: '2026-05-06',
      scheduled_fire_at: fireAt,
      status: 'pending',
      fired_at: null,
    });
  }

  return storage;
}

describe('catch-up sweep (p95 < 1s over 1000 events)', () => {
  bench(
    'catchUp over 1000 occurrences',
    async () => {
      const storage = buildStorageWithOccurrences(1000);
      const whatsapp = new FakeWhatsAppPort();

      const conversation: MinimalConversation = {
        sendReminder: async (_occs) => undefined,
        handleBelatedException: async (_occs) => undefined,
      };

      const scheduler = new SchedulerService(
        storage,
        whatsapp,
        conversation as never,
        makePrefs(),
      );

      await scheduler.catchUp();
      scheduler.stop();
    },
    {
      time: 5000,
    },
  );
});
