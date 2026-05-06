import { describe, it, expect, beforeEach } from 'vitest';
import { DateTime } from 'luxon';
import { InMemoryStorageAdapter } from '../../../src/lib/storage/in-memory-adapter.js';
import { FakeWhatsAppPort } from '../../../src/lib/whatsapp/fake-adapter.js';
import { SchedulerService } from '../../../src/services/scheduler-service.js';
import type { EventOccurrence } from '../../../src/models/event-occurrence.js';

// ---------------------------------------------------------------------------
// Minimal stub for ConversationService
// ---------------------------------------------------------------------------

class NoopConversationService {
  async sendReminder(_occs: EventOccurrence[]): Promise<void> {}
  async handleBelatedException(_occs: EventOccurrence[]): Promise<void> {}
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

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

function seedOldTerminalOccurrence(
  storage: InMemoryStorageAdapter,
  daysAgo: number,
  status: 'sent' | 'sent_late' | 'skipped' | 'failed_after_retries' | 'missed',
) {
  const contact = storage.createContact({
    phone_e164: `+41790${Math.random().toString().slice(2, 9)}`,
    display_name: 'Test',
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
  const firedAt =
    DateTime.utc().minus({ days: daysAgo }).toISO() ?? new Date().toISOString();
  const occurrence = storage.createOccurrence({
    event_id: event.id,
    occurrence_date: '2026-01-01',
    scheduled_fire_at: firedAt,
    status,
    fired_at: firedAt,
  });
  const draft = storage.createDraft({
    occurrence_id: occurrence.id,
    language: 'en',
    tone: 'warm',
    template_variant_id: 'en-birthday-warm-1',
    body: 'Happy Birthday!',
    status: 'sent',
    edited_body: null,
  });
  storage.createDispatchAttempt({
    draft_id: draft.id,
    attempt_number: 1,
    started_at: firedAt,
    completed_at: firedAt,
    outcome: 'success',
    error_class: null,
    error_detail: null,
  });
  return { occurrence, draft };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('SchedulerService.runRetentionSweep (T071 / FR-021)', () => {
  let storage: InMemoryStorageAdapter;
  let scheduler: SchedulerService;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    const whatsapp = new FakeWhatsAppPort();
    const conversation = new NoopConversationService();
    scheduler = new SchedulerService(
      storage,
      whatsapp,
      conversation as never,
      makePrefs(),
    );
  });

  it('purges drafts and dispatch attempts older than 90 days', () => {
    // 95 days old — should be purged
    const { draft } = seedOldTerminalOccurrence(storage, 95, 'sent');

    scheduler.runRetentionSweep();

    expect(storage.getDraftById(draft.id)).toBeNull();
    expect(storage.listAttemptsByDraft(draft.id)).toHaveLength(0);
  });

  it('keeps drafts and attempts that are less than 90 days old', () => {
    // 30 days old — should be retained
    const { draft } = seedOldTerminalOccurrence(storage, 30, 'sent');

    scheduler.runRetentionSweep();

    expect(storage.getDraftById(draft.id)).not.toBeNull();
    expect(storage.listAttemptsByDraft(draft.id)).toHaveLength(1);
  });

  it('purges only terminal occurrences, not pending ones', () => {
    // 95-day-old terminal
    const { draft: oldDraft } = seedOldTerminalOccurrence(storage, 95, 'sent');

    // Fresh pending occurrence
    const contact2 = storage.createContact({
      phone_e164: '+41791112233',
      display_name: 'Bob',
      relationship: null,
      tone_override: null,
      language_override: null,
    });
    const event2 = storage.createEvent({
      contact_id: contact2.id,
      category: 'birthday',
      origin_date: '1990-05-06',
      origin_year_known: 1,
      recurrence: 'annual',
      notes: null,
      inferred: 0,
    });
    const futureOcc = storage.createOccurrence({
      event_id: event2.id,
      occurrence_date: '2026-05-06',
      scheduled_fire_at: DateTime.utc().plus({ days: 1 }).toISO() ?? '',
      status: 'pending',
      fired_at: null,
    });
    const activeDraft = storage.createDraft({
      occurrence_id: futureOcc.id,
      language: 'en',
      tone: 'warm',
      template_variant_id: 'en-birthday-warm-1',
      body: 'Happy Birthday!',
      status: 'proposed',
      edited_body: null,
    });

    scheduler.runRetentionSweep();

    // Old terminal draft should be gone
    expect(storage.getDraftById(oldDraft.id)).toBeNull();
    // Active pending draft should remain
    expect(storage.getDraftById(activeDraft.id)).not.toBeNull();
  });

  it('handles an empty store without errors', () => {
    expect(() => scheduler.runRetentionSweep()).not.toThrow();
  });

  it('purges all terminal status types (sent_late, skipped, failed_after_retries, missed)', () => {
    const statuses = [
      'sent_late',
      'skipped',
      'failed_after_retries',
      'missed',
    ] as const;

    const draftIds = statuses.map((status) => {
      const { draft } = seedOldTerminalOccurrence(storage, 91, status);
      return draft.id;
    });

    scheduler.runRetentionSweep();

    for (const draftId of draftIds) {
      expect(storage.getDraftById(draftId)).toBeNull();
    }
  });
});
