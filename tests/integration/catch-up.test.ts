import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { DateTime } from 'luxon';
import { InMemoryStorageAdapter } from '../../src/lib/storage/in-memory-adapter.js';
import { FakeWhatsAppPort } from '../../src/lib/whatsapp/fake-adapter.js';
import { SchedulerService } from '../../src/services/scheduler-service.js';
import type { EventOccurrence } from '../../src/models/event-occurrence.js';

// ---------------------------------------------------------------------------
// Minimal stub ConversationService for scheduler tests
// ---------------------------------------------------------------------------

interface CapturedCall {
  type: 'reminder' | 'belated';
  occurrences: EventOccurrence[];
}

class StubConversationService {
  readonly calls: CapturedCall[] = [];

  async sendReminder(occurrences: EventOccurrence[]): Promise<void> {
    this.calls.push({ type: 'reminder', occurrences: [...occurrences] });
  }

  async handleBelatedException(occurrences: EventOccurrence[]): Promise<void> {
    this.calls.push({ type: 'belated', occurrences: [...occurrences] });
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makePrefs(belated_grace_days = 7) {
  return {
    id: 1 as const,
    primary_language: 'en' as const,
    default_tone: 'warm' as const,
    lead_time_days: 1,
    same_day_reminder: 1 as const,
    time_zone: 'UTC',
    belated_grace_days,
    inference_enabled: 1 as const,
    keychain_caching_enabled: 1 as const,
    updated_at: DateTime.utc().toISO() ?? new Date().toISOString(),
  };
}

function createOccurrence(
  storage: InMemoryStorageAdapter,
  scheduledFireAt: string,
): EventOccurrence {
  const contact = storage.createContact({
    phone_e164: `+41790000${Math.random().toString().slice(2, 8)}`,
    display_name: 'Test Contact',
    relationship: null,
    tone_override: null,
    language_override: null,
  });
  const event = storage.createEvent({
    contact_id: contact.id,
    category: 'birthday',
    origin_date: '1990-05-06',
    origin_year_known: 1,
    recurrence: 'annual',
    notes: null,
    inferred: 0,
  });
  return storage.createOccurrence({
    event_id: event.id,
    occurrence_date: '2026-05-06',
    scheduled_fire_at: scheduledFireAt,
    status: 'pending',
    fired_at: null,
  });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('SchedulerService catch-up sweep (FR-023)', () => {
  let storage: InMemoryStorageAdapter;
  let whatsapp: FakeWhatsAppPort;
  let conversation: StubConversationService;
  let scheduler: SchedulerService;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    whatsapp = new FakeWhatsAppPort();
    conversation = new StubConversationService();
    scheduler = new SchedulerService(
      storage,
      whatsapp,
      // Cast needed because StubConversationService only implements the methods
      // SchedulerService actually calls.
      conversation as never,
      makePrefs(),
    );
    vi.useFakeTimers();
  });

  afterEach(() => {
    scheduler.stop();
    vi.useRealTimers();
  });

  it('fires occurrences scheduled within the past 24h on next start()', async () => {
    const now = DateTime.utc();
    // Scheduled 12 hours ago — within the 24h grace window
    const fireAt = now.minus({ hours: 12 }).toISO() ?? new Date().toISOString();
    createOccurrence(storage, fireAt);

    await scheduler.start();
    scheduler.stop();

    // Should have been fired as a late reminder
    const reminderCalls = conversation.calls.filter((c) => c.type === 'reminder');
    expect(reminderCalls).toHaveLength(1);

    // Status should now be 'fired' (catchUp fires and marks fired)
    const all = storage.listPendingOccurrencesBefore('9999-12-31T23:59:59Z');
    expect(all).toHaveLength(0); // no longer pending
  });

  it('marks occurrences older than 24h as missed on start()', async () => {
    const now = DateTime.utc();
    // Scheduled 25 hours ago — outside the 24h grace window
    const fireAt = now.minus({ hours: 25 }).toISO() ?? new Date().toISOString();
    const occ = createOccurrence(storage, fireAt);

    await scheduler.start();
    scheduler.stop();

    // Should NOT have been fired as a reminder
    const reminderCalls = conversation.calls.filter((c) => c.type === 'reminder');
    expect(reminderCalls).toHaveLength(0);

    // Should be marked 'missed'
    const updated = storage.getOccurrenceById(occ.id);
    expect(updated?.status).toBe('missed');
  });

  it('surfaces missed occurrences within grace window via handleBelatedException()', async () => {
    const now = DateTime.utc();
    // Scheduled 3 days ago — older than 24h but within 7-day grace
    const fireAt = now.minus({ days: 3 }).toISO() ?? new Date().toISOString();
    createOccurrence(storage, fireAt);

    await scheduler.start();
    scheduler.stop();

    // Should call handleBelatedException
    const belatedCalls = conversation.calls.filter((c) => c.type === 'belated');
    expect(belatedCalls.length).toBeGreaterThan(0);
    expect(belatedCalls[0]?.occurrences).toHaveLength(1);
  });

  it('does not surface missed occurrences outside the belated_grace_days window', async () => {
    const now = DateTime.utc();
    // Scheduled 10 days ago — beyond the 7-day grace window
    const fireAt = now.minus({ days: 10 }).toISO() ?? new Date().toISOString();
    createOccurrence(storage, fireAt);

    await scheduler.start();
    scheduler.stop();

    // Should call handleBelatedException with empty array (or not at all)
    const belatedCalls = conversation.calls.filter((c) => c.type === 'belated');
    const allBelatedOccs = belatedCalls.flatMap((c) => c.occurrences);
    expect(allBelatedOccs).toHaveLength(0);
  });

  it('does not fire future occurrences during catch-up', async () => {
    const now = DateTime.utc();
    // Scheduled 5 minutes in the future — should not fire yet
    const fireAt = now.plus({ minutes: 5 }).toISO() ?? new Date().toISOString();
    createOccurrence(storage, fireAt);

    await scheduler.start();
    scheduler.stop();

    const reminderCalls = conversation.calls.filter((c) => c.type === 'reminder');
    expect(reminderCalls).toHaveLength(0);
  });
});
