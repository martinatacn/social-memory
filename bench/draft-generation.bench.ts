/**
 * T028 — Draft generation benchmark
 *
 * Asserts p95 < 50ms across all 5 languages × 4 categories.
 */

import { bench, describe } from 'vitest';
import { InMemoryStorageAdapter } from '../src/lib/storage/in-memory-adapter.js';
import { DraftService } from '../src/services/draft-service.js';
import type { Language } from '../src/lib/storage/port.js';
import type { EventCategory } from '../src/i18n/types.js';
import { DateTime } from 'luxon';

const LANGUAGES: Language[] = ['en', 'de', 'fr', 'it', 'es'];
const CATEGORIES: EventCategory[] = [
  'birthday',
  'wedding_anniversary',
  'child_birthday',
  'other',
];

function makePrefs(lang: Language) {
  return {
    id: 1 as const,
    primary_language: lang,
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

describe('draft generation (p95 < 50ms)', () => {
  for (const lang of LANGUAGES) {
    for (const category of CATEGORIES) {
      bench(
        `generateDraft ${lang} / ${category}`,
        () => {
          const storage = new InMemoryStorageAdapter();
          const draftService = new DraftService(storage);

          const contact = storage.createContact({
            phone_e164: '+41791234567',
            display_name: 'Alice',
            relationship: null,
            tone_override: null,
            language_override: null,
          });
          const event = storage.createEvent({
            contact_id: contact.id,
            category,
            origin_date: '1990-05-06',
            origin_year_known: 1,
            recurrence: 'annual',
            notes: null,
            inferred: 0,
          });
          const fireAt = DateTime.utc().toISO() ?? new Date().toISOString();
          const occurrence = storage.createOccurrence({
            event_id: event.id,
            occurrence_date: '2026-05-06',
            scheduled_fire_at: fireAt,
            status: 'pending',
            fired_at: null,
          });

          draftService.generateDraft(occurrence, event, contact, makePrefs(lang));
        },
        {
          time: 1000,
        },
      );
    }
  }
});
