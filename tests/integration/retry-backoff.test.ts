import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { DateTime } from 'luxon';
import { InMemoryStorageAdapter } from '../../src/lib/storage/in-memory-adapter.js';
import { FakeWhatsAppPort } from '../../src/lib/whatsapp/fake-adapter.js';
import { DispatchService } from '../../src/services/dispatch-service.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildScenario(storage: InMemoryStorageAdapter) {
  const contact = storage.createContact({
    phone_e164: '+41791234567',
    display_name: 'Alice',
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
  const fireAt = DateTime.utc().minus({ hours: 1 }).toISO() ?? new Date().toISOString();
  const occurrence = storage.createOccurrence({
    event_id: event.id,
    occurrence_date: '2026-05-06',
    scheduled_fire_at: fireAt,
    status: 'fired',
    fired_at: fireAt,
  });
  const draft = storage.createDraft({
    occurrence_id: occurrence.id,
    language: 'en',
    tone: 'warm',
    template_variant_id: 'en-birthday-warm-1',
    body: 'Happy Birthday, Alice!',
    status: 'approved',
    edited_body: null,
  });
  return { contact, event, occurrence, draft };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('DispatchService retry backoff (FR-024)', () => {
  let storage: InMemoryStorageAdapter;
  let whatsapp: FakeWhatsAppPort;
  let dispatch: DispatchService;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    whatsapp = new FakeWhatsAppPort();
    dispatch = new DispatchService(storage, whatsapp);

    // Use fake timers to speed up backoff delays
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('succeeds immediately when no failures are simulated', async () => {
    const { draft, contact } = buildScenario(storage);

    await dispatch.dispatch(draft.id, contact.phone_e164);

    const sent = whatsapp.getSentMessages();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.body).toBe('Happy Birthday, Alice!');

    const updatedDraft = storage.getDraftById(draft.id);
    expect(updatedDraft?.status).toBe('sent');
  });

  it('retries on transient failure and succeeds on retry', async () => {
    const { draft, contact } = buildScenario(storage);

    // Fail once, then succeed
    whatsapp.simulateFailure(1);

    // dispatchWithRetry runs in background; advance timers to trigger delay
    const retryPromise = dispatch.dispatchWithRetry(draft.id, contact.phone_e164);

    // Advance past the 30s base delay
    await vi.advanceTimersByTimeAsync(31_000);

    await retryPromise;

    const sent = whatsapp.getSentMessages();
    expect(sent).toHaveLength(1);

    const updatedOccurrence = storage.getOccurrenceById(
      storage.getDraftById(draft.id)?.occurrence_id ?? 0,
    );
    expect(['sent', 'sent_late']).toContain(updatedOccurrence?.status);
  });

  it('marks occurrence as failed_after_retries after budget is exhausted', async () => {
    const { draft, contact, occurrence } = buildScenario(storage);

    // Fail for more than 1 hour worth of attempts
    whatsapp.simulateFailure(999);

    const notifiedDraftIds: number[] = [];
    const fakeConversation = {
      notifyDispatchFailed: async (draftId: number) => {
        notifiedDraftIds.push(draftId);
      },
    };
    dispatch.setConversationService(fakeConversation as never);

    const retryPromise = dispatch.dispatchWithRetry(draft.id, contact.phone_e164);

    // Advance past the 1-hour budget (3_600_000 ms)
    // First attempt: 30s wait, second: 60s, third: 120s, fourth: 240s, fifth: 480s,
    // sixth: 960s, seventh: 1920s ... total soon exceeds 1h
    await vi.advanceTimersByTimeAsync(3_700_000);

    await retryPromise;

    const updatedOccurrence = storage.getOccurrenceById(occurrence.id);
    expect(updatedOccurrence?.status).toBe('failed_after_retries');

    // Should have notified the user
    expect(notifiedDraftIds).toContain(draft.id);
  });

  it('records dispatch attempt rows for each attempt', async () => {
    const { draft, contact } = buildScenario(storage);

    // Fail once, then succeed
    whatsapp.simulateFailure(1);

    const retryPromise = dispatch.dispatchWithRetry(draft.id, contact.phone_e164);
    await vi.advanceTimersByTimeAsync(31_000);
    await retryPromise;

    const attempts = storage.listAttemptsByDraft(draft.id);
    // At minimum: 1 failed attempt + 1 success attempt
    expect(attempts.length).toBeGreaterThanOrEqual(2);

    const failedAttempts = attempts.filter((a) => a.outcome === 'transient_error');
    expect(failedAttempts).toHaveLength(1);

    const successAttempts = attempts.filter((a) => a.outcome === 'success');
    expect(successAttempts).toHaveLength(1);
  });

  it('marks occurrence as failed_after_retries for permanent invalid_recipient error', async () => {
    const { draft, contact, occurrence } = buildScenario(storage);

    // Replace sendText with a function that always throws invalid_recipient
    const badWhatsApp = {
      sendText: async (_to: string, _body: string): Promise<void> => {
        throw new Error('invalid_recipient');
      },
      onMessage: () => undefined,
      getStatus: () => 'disconnected' as const,
      disconnect: () => undefined,
      pair: async () => undefined,
    };

    const dispatchBad = new DispatchService(storage, badWhatsApp);

    await dispatchBad.dispatch(draft.id, contact.phone_e164);

    const updatedOccurrence = storage.getOccurrenceById(occurrence.id);
    expect(updatedOccurrence?.status).toBe('failed_after_retries');
  });
});
