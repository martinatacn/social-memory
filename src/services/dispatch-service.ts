import { DateTime } from 'luxon';
import type { StoragePort } from '../lib/storage/port.js';
import type { WhatsAppPort } from '../lib/whatsapp/port.js';
import type { ConversationService } from './conversation-service.js';

/** Base backoff delay in ms (30 s) */
const RETRY_BASE_MS = 30_000;
/** Total budget for retries: 1 hour in ms */
const RETRY_BUDGET_MS = 60 * 60 * 1_000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class DispatchError extends Error {
  readonly errorClass: string;

  constructor(message: string, errorClass: string) {
    super(message);
    this.name = 'DispatchError';
    this.errorClass = errorClass;
  }
}

export class DispatchService {
  private readonly storage: StoragePort;
  private readonly whatsapp: WhatsAppPort;
  private conversation: ConversationService | null = null;

  constructor(storage: StoragePort, whatsapp: WhatsAppPort) {
    this.storage = storage;
    this.whatsapp = whatsapp;
  }

  /**
   * Inject the ConversationService after construction to break the circular
   * dependency (ConversationService → DispatchService → ConversationService).
   */
  setConversationService(conversation: ConversationService): void {
    this.conversation = conversation;
  }

  /**
   * Dispatch with exponential backoff retry (FR-024).
   * Base delay: 30s. Factor: 2. Budget: 1 hour.
   * On permanent success: marks sent.
   * After budget exhausted: marks occurrence 'failed_after_retries', notifies via conversation.
   */
  async dispatchWithRetry(draftId: number, recipientPhone: string): Promise<void> {
    const startTime = Date.now();
    let attemptDelayMs = RETRY_BASE_MS;

    for (;;) {
      try {
        await this.dispatch(draftId, recipientPhone);
        return; // success
      } catch (err: unknown) {
        if (err instanceof DispatchError && err.errorClass === 'not_found') {
          // Non-retryable: draft or occurrence not found
          throw err;
        }

        const elapsed = Date.now() - startTime;
        if (elapsed + attemptDelayMs > RETRY_BUDGET_MS) {
          // Budget exhausted — mark failure and notify user
          const draft = this.storage.getDraftById(draftId);
          if (draft !== null) {
            const occurrence = this.storage.getOccurrenceById(draft.occurrence_id);
            if (occurrence !== null) {
              this.storage.updateOccurrence(occurrence.id, {
                status: 'failed_after_retries',
              });
            }
          }
          if (this.conversation !== null) {
            await this.conversation.notifyDispatchFailed(draftId);
          }
          return;
        }

        await delay(attemptDelayMs);
        // Cap: total budget remaining, never exceed remaining budget
        attemptDelayMs = Math.min(attemptDelayMs * 2, RETRY_BUDGET_MS);
      }
    }
  }

  /**
   * Dispatch a draft to the given recipient phone.
   * Marks draft 'sent' + occurrence 'sent' (or 'sent_late') on success.
   * On invalid_recipient error: marks occurrence 'failed_after_retries' and contact undeliverable.
   * Throws DispatchError on other failures.
   */
  async dispatch(draftId: number, recipientPhone: string): Promise<void> {
    const draft = this.storage.getDraftById(draftId);
    if (draft === null) {
      throw new DispatchError(`Draft not found: ${draftId}`, 'not_found');
    }

    const occurrence = this.storage.getOccurrenceById(draft.occurrence_id);
    if (occurrence === null) {
      throw new DispatchError(`Occurrence not found for draft ${draftId}`, 'not_found');
    }

    const bodyToSend = draft.edited_body ?? draft.body;
    const startedAt = DateTime.utc().toISO() ?? new Date().toISOString();
    const attemptNumber =
      this.storage.listAttemptsByDraft(draftId).length + 1;

    try {
      await this.whatsapp.sendText(recipientPhone, bodyToSend);
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      const isInvalidRecipient =
        errorMsg.toLowerCase().includes('invalid_recipient') ||
        errorMsg.toLowerCase().includes('invalid recipient');

      this.storage.createDispatchAttempt({
        draft_id: draftId,
        attempt_number: attemptNumber,
        started_at: startedAt,
        completed_at: DateTime.utc().toISO() ?? new Date().toISOString(),
        outcome: isInvalidRecipient ? 'permanent_error' : 'transient_error',
        error_class: isInvalidRecipient ? 'invalid_recipient' : 'network',
        error_detail: errorMsg.slice(0, 500),
      });

      if (isInvalidRecipient) {
        this.storage.updateOccurrence(occurrence.id, { status: 'failed_after_retries' });
        this.storage.updateDraft(draftId, { status: 'sent' });
        // Mark contact as undeliverable
        const event = this.storage.getEventById(
          occurrence.event_id,
        );
        if (event !== null) {
          this.markContactUndeliverable(event.contact_id);
        }
        return;
      }

      throw new DispatchError(`Send failed: ${errorMsg}`, 'network');
    }

    // Success path
    const completedAt = DateTime.utc().toISO() ?? new Date().toISOString();

    this.storage.createDispatchAttempt({
      draft_id: draftId,
      attempt_number: attemptNumber,
      started_at: startedAt,
      completed_at: completedAt,
      outcome: 'success',
      error_class: null,
      error_detail: null,
    });

    this.storage.updateDraft(draftId, { status: 'sent' });

    // Determine if this is a late send
    const scheduledAt = DateTime.fromISO(occurrence.scheduled_fire_at, { zone: 'utc' });
    const now = DateTime.utc();
    const isLate = now > scheduledAt;

    this.storage.updateOccurrence(occurrence.id, {
      status: isLate ? 'sent_late' : 'sent',
    });
  }

  /**
   * Mark a contact as undeliverable by appending 'UNDELIVERABLE' to their relationship field.
   */
  markContactUndeliverable(contactId: number): void {
    const contact = this.storage.getContactById(contactId);
    if (contact === null) return;

    const currentRelationship = contact.relationship ?? '';
    const alreadyMarked = currentRelationship.includes('UNDELIVERABLE');
    if (!alreadyMarked) {
      const newRelationship = currentRelationship.length > 0
        ? `${currentRelationship};UNDELIVERABLE`
        : 'UNDELIVERABLE';
      this.storage.updateContact(contactId, { relationship: newRelationship });
    }
  }
}
