import { DateTime } from 'luxon';
import type {
  StoragePort,
  Contact,
  NewContact,
  UpdateContact,
  Event,
  NewEvent,
  UpdateEvent,
  EventOccurrence,
  NewEventOccurrence,
  UpdateEventOccurrence,
  GreetingDraft,
  NewGreetingDraft,
  UpdateGreetingDraft,
  DispatchAttempt,
  NewDispatchAttempt,
  Preferences,
  UpdatePreferences,
} from './port.js';

function nowUtc(): string {
  return DateTime.utc().toISO() ?? new Date().toISOString();
}

function applyPatch<T>(target: T, patch: Partial<T>): T {
  return { ...target, ...patch };
}

/**
 * In-memory implementation of StoragePort for tests.
 * Data lives only in process memory — no encryption, no disk.
 */
export class InMemoryStorageAdapter implements StoragePort {
  private contacts: Contact[] = [];
  private events: Event[] = [];
  private occurrences: EventOccurrence[] = [];
  private drafts: GreetingDraft[] = [];
  private attempts: DispatchAttempt[] = [];
  private preferences: Preferences | null = null;

  private contactSeq = 1;
  private eventSeq = 1;
  private occurrenceSeq = 1;
  private draftSeq = 1;
  private attemptSeq = 1;

  // ---------------------------------------------------------------------------
  // Contact
  // ---------------------------------------------------------------------------

  createContact(contact: NewContact): Contact {
    const now = nowUtc();
    const row: Contact = { ...contact, id: this.contactSeq++, created_at: now, updated_at: now };
    this.contacts.push(row);
    return { ...row };
  }

  getContactById(id: number): Contact | null {
    return this.contacts.find((c) => c.id === id) ?? null;
  }

  getContactByPhone(phone: string): Contact | null {
    return this.contacts.find((c) => c.phone_e164 === phone) ?? null;
  }

  listContacts(): Contact[] {
    return [...this.contacts].sort((a, b) =>
      a.display_name.toLowerCase().localeCompare(b.display_name.toLowerCase()),
    );
  }

  updateContact(id: number, patch: UpdateContact): Contact | null {
    const idx = this.contacts.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const existing = this.contacts[idx] as Contact;
    const updated: Contact = applyPatch(existing, { ...patch, updated_at: nowUtc() } as Partial<Contact>);
    this.contacts[idx] = updated;
    return { ...updated };
  }

  deleteContact(id: number): boolean {
    const idx = this.contacts.findIndex((c) => c.id === id);
    if (idx === -1) return false;
    this.contacts.splice(idx, 1);
    // Cascade delete events
    const eventIds = this.events.filter((e) => e.contact_id === id).map((e) => e.id);
    this.events = this.events.filter((e) => e.contact_id !== id);
    // Cascade delete occurrences
    const occurrenceIds = this.occurrences
      .filter((o) => eventIds.includes(o.event_id))
      .map((o) => o.id);
    this.occurrences = this.occurrences.filter((o) => !eventIds.includes(o.event_id));
    // Cascade delete drafts
    const draftIds = this.drafts
      .filter((d) => occurrenceIds.includes(d.occurrence_id))
      .map((d) => d.id);
    this.drafts = this.drafts.filter((d) => !occurrenceIds.includes(d.occurrence_id));
    // Cascade delete attempts
    this.attempts = this.attempts.filter((a) => !draftIds.includes(a.draft_id));
    return true;
  }

  // ---------------------------------------------------------------------------
  // Event
  // ---------------------------------------------------------------------------

  createEvent(event: NewEvent): Event {
    const now = nowUtc();
    const row: Event = { ...event, id: this.eventSeq++, created_at: now, updated_at: now };
    this.events.push(row);
    return { ...row };
  }

  getEventById(id: number): Event | null {
    return this.events.find((e) => e.id === id) ?? null;
  }

  listEventsByContact(contactId: number): Event[] {
    return this.events.filter((e) => e.contact_id === contactId);
  }

  listAllEvents(): Event[] {
    return [...this.events];
  }

  updateEvent(id: number, patch: UpdateEvent): Event | null {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) return null;
    const existing = this.events[idx] as Event;
    const updated: Event = applyPatch(existing, { ...patch, updated_at: nowUtc() } as Partial<Event>);
    this.events[idx] = updated;
    return { ...updated };
  }

  deleteEvent(id: number): boolean {
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    this.events.splice(idx, 1);
    const occurrenceIds = this.occurrences
      .filter((o) => o.event_id === id)
      .map((o) => o.id);
    this.occurrences = this.occurrences.filter((o) => o.event_id !== id);
    const draftIds = this.drafts
      .filter((d) => occurrenceIds.includes(d.occurrence_id))
      .map((d) => d.id);
    this.drafts = this.drafts.filter((d) => !occurrenceIds.includes(d.occurrence_id));
    this.attempts = this.attempts.filter((a) => !draftIds.includes(a.draft_id));
    return true;
  }

  // ---------------------------------------------------------------------------
  // EventOccurrence
  // ---------------------------------------------------------------------------

  createOccurrence(occurrence: NewEventOccurrence): EventOccurrence {
    const now = nowUtc();
    const row: EventOccurrence = {
      ...occurrence,
      id: this.occurrenceSeq++,
      created_at: now,
      updated_at: now,
    };
    this.occurrences.push(row);
    return { ...row };
  }

  getOccurrenceById(id: number): EventOccurrence | null {
    return this.occurrences.find((o) => o.id === id) ?? null;
  }

  getOccurrenceByEventAndDate(eventId: number, date: string): EventOccurrence | null {
    return (
      this.occurrences.find((o) => o.event_id === eventId && o.occurrence_date === date) ?? null
    );
  }

  listPendingOccurrencesBefore(fireAt: string): EventOccurrence[] {
    return this.occurrences
      .filter((o) => o.status === 'pending' && o.scheduled_fire_at <= fireAt)
      .sort((a, b) => a.scheduled_fire_at.localeCompare(b.scheduled_fire_at));
  }

  listMissedOccurrences(): EventOccurrence[] {
    return this.occurrences
      .filter((o) => o.status === 'missed')
      .sort((a, b) => a.scheduled_fire_at.localeCompare(b.scheduled_fire_at));
  }

  updateOccurrence(id: number, patch: UpdateEventOccurrence): EventOccurrence | null {
    const idx = this.occurrences.findIndex((o) => o.id === id);
    if (idx === -1) return null;
    const existing = this.occurrences[idx] as EventOccurrence;
    const updated: EventOccurrence = applyPatch(existing, {
      ...patch,
      updated_at: nowUtc(),
    } as Partial<EventOccurrence>);
    this.occurrences[idx] = updated;
    return { ...updated };
  }

  // ---------------------------------------------------------------------------
  // GreetingDraft
  // ---------------------------------------------------------------------------

  createDraft(draft: NewGreetingDraft): GreetingDraft {
    const now = nowUtc();
    const row: GreetingDraft = { ...draft, id: this.draftSeq++, created_at: now, updated_at: now };
    this.drafts.push(row);
    return { ...row };
  }

  getDraftById(id: number): GreetingDraft | null {
    return this.drafts.find((d) => d.id === id) ?? null;
  }

  getDraftByOccurrence(occurrenceId: number): GreetingDraft | null {
    return this.drafts.find((d) => d.occurrence_id === occurrenceId) ?? null;
  }

  updateDraft(id: number, patch: UpdateGreetingDraft): GreetingDraft | null {
    const idx = this.drafts.findIndex((d) => d.id === id);
    if (idx === -1) return null;
    const existing = this.drafts[idx] as GreetingDraft;
    const updated: GreetingDraft = applyPatch(existing, {
      ...patch,
      updated_at: nowUtc(),
    } as Partial<GreetingDraft>);
    this.drafts[idx] = updated;
    return { ...updated };
  }

  // ---------------------------------------------------------------------------
  // DispatchAttempt
  // ---------------------------------------------------------------------------

  createDispatchAttempt(attempt: NewDispatchAttempt): DispatchAttempt {
    const row: DispatchAttempt = { ...attempt, id: this.attemptSeq++ };
    this.attempts.push(row);
    return { ...row };
  }

  listAttemptsByDraft(draftId: number): DispatchAttempt[] {
    return this.attempts
      .filter((a) => a.draft_id === draftId)
      .sort((a, b) => a.attempt_number - b.attempt_number);
  }

  purgeOldAttempts(olderThanUtc: string): number {
    const before = this.attempts.length;
    this.attempts = this.attempts.filter((a) => a.started_at >= olderThanUtc);
    return before - this.attempts.length;
  }

  purgeOldDrafts(olderThanUtc: string): number {
    const TERMINAL_STATUSES: ReadonlyArray<string> = ['sent', 'sent_late', 'skipped', 'failed_after_retries', 'missed'];
    const before = this.drafts.length;
    // Find occurrences that are terminal and whose fired_at is before the cutoff
    const terminalOccurrenceIds = new Set<number>(
      this.occurrences
        .filter(
          (o) =>
            TERMINAL_STATUSES.includes(o.status) &&
            o.fired_at !== null &&
            o.fired_at < olderThanUtc,
        )
        .map((o) => o.id),
    );
    // Also purge attempts for these drafts
    const purgedDraftIds = new Set<number>(
      this.drafts
        .filter((d) => terminalOccurrenceIds.has(d.occurrence_id))
        .map((d) => d.id),
    );
    this.attempts = this.attempts.filter((a) => !purgedDraftIds.has(a.draft_id));
    this.drafts = this.drafts.filter((d) => !terminalOccurrenceIds.has(d.occurrence_id));
    return before - this.drafts.length;
  }

  // ---------------------------------------------------------------------------
  // Preferences
  // ---------------------------------------------------------------------------

  getPreferences(): Preferences | null {
    return this.preferences;
  }

  upsertPreferences(prefs: UpdatePreferences): Preferences {
    const now = nowUtc();
    if (this.preferences === null) {
      this.preferences = {
        id: 1,
        primary_language: prefs.primary_language ?? 'en',
        default_tone: prefs.default_tone ?? 'warm',
        lead_time_days: prefs.lead_time_days ?? 1,
        same_day_reminder: prefs.same_day_reminder ?? 1,
        time_zone:
          prefs.time_zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        belated_grace_days: prefs.belated_grace_days ?? 7,
        inference_enabled: prefs.inference_enabled ?? 1,
        keychain_caching_enabled: prefs.keychain_caching_enabled ?? 1,
        updated_at: now,
      };
    } else {
      this.preferences = {
        ...this.preferences,
        ...prefs,
        id: 1,
        updated_at: now,
      };
    }
    return { ...this.preferences };
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  wipe(): void {
    this.contacts = [];
    this.events = [];
    this.occurrences = [];
    this.drafts = [];
    this.attempts = [];
    this.preferences = null;
    this.contactSeq = 1;
    this.eventSeq = 1;
    this.occurrenceSeq = 1;
    this.draftSeq = 1;
    this.attemptSeq = 1;
  }

  close(): void {
    // no-op for in-memory
  }
}
