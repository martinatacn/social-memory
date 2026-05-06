import type { EventCategory, Tone } from '../../i18n/types.js';

export type Language = 'en' | 'de' | 'fr' | 'it' | 'es';
export type Recurrence = 'annual' | 'one_off';

export type OccurrenceStatus =
  | 'pending'
  | 'fired'
  | 'sent'
  | 'sent_late'
  | 'skipped'
  | 'failed_after_retries'
  | 'missed';

export type DraftStatus = 'proposed' | 'edited' | 'approved' | 'sent' | 'skipped';

export type DispatchOutcome = 'success' | 'transient_error' | 'permanent_error';

export interface Contact {
  id: number;
  phone_e164: string;
  display_name: string;
  relationship: string | null;
  tone_override: Tone | null;
  language_override: Language | null;
  created_at: string;
  updated_at: string;
}

export type NewContact = Omit<Contact, 'id' | 'created_at' | 'updated_at'>;
export type UpdateContact = Partial<Omit<Contact, 'id' | 'created_at' | 'updated_at'>>;

export interface Event {
  id: number;
  contact_id: number;
  category: EventCategory;
  origin_date: string;
  origin_year_known: 0 | 1;
  recurrence: Recurrence;
  notes: string | null;
  inferred: 0 | 1;
  created_at: string;
  updated_at: string;
}

export type NewEvent = Omit<Event, 'id' | 'created_at' | 'updated_at'>;
export type UpdateEvent = Partial<Omit<Event, 'id' | 'created_at' | 'updated_at'>>;

export interface EventOccurrence {
  id: number;
  event_id: number;
  occurrence_date: string;
  scheduled_fire_at: string;
  status: OccurrenceStatus;
  fired_at: string | null;
  created_at: string;
  updated_at: string;
}

export type NewEventOccurrence = Omit<EventOccurrence, 'id' | 'created_at' | 'updated_at'>;
export type UpdateEventOccurrence = Partial<
  Omit<EventOccurrence, 'id' | 'created_at' | 'updated_at'>
>;

export interface GreetingDraft {
  id: number;
  occurrence_id: number;
  language: Language;
  tone: Tone;
  template_variant_id: string;
  body: string;
  status: DraftStatus;
  edited_body: string | null;
  created_at: string;
  updated_at: string;
}

export type NewGreetingDraft = Omit<GreetingDraft, 'id' | 'created_at' | 'updated_at'>;
export type UpdateGreetingDraft = Partial<
  Omit<GreetingDraft, 'id' | 'created_at' | 'updated_at'>
>;

export interface DispatchAttempt {
  id: number;
  draft_id: number;
  attempt_number: number;
  started_at: string;
  completed_at: string | null;
  outcome: DispatchOutcome;
  error_class: string | null;
  error_detail: string | null;
}

export type NewDispatchAttempt = Omit<DispatchAttempt, 'id'>;

export interface Preferences {
  id: 1;
  primary_language: Language;
  default_tone: Tone;
  lead_time_days: number;
  same_day_reminder: 0 | 1;
  time_zone: string;
  belated_grace_days: number;
  inference_enabled: 0 | 1;
  keychain_caching_enabled: 0 | 1;
  updated_at: string;
}

export type UpdatePreferences = Partial<Omit<Preferences, 'id' | 'updated_at'>>;

export interface StoragePort {
  // Contact
  createContact(contact: NewContact): Contact;
  getContactById(id: number): Contact | null;
  getContactByPhone(phone: string): Contact | null;
  listContacts(): Contact[];
  updateContact(id: number, patch: UpdateContact): Contact | null;
  deleteContact(id: number): boolean;

  // Event
  createEvent(event: NewEvent): Event;
  getEventById(id: number): Event | null;
  listEventsByContact(contactId: number): Event[];
  listAllEvents(): Event[];
  updateEvent(id: number, patch: UpdateEvent): Event | null;
  deleteEvent(id: number): boolean;

  // EventOccurrence
  createOccurrence(occurrence: NewEventOccurrence): EventOccurrence;
  getOccurrenceById(id: number): EventOccurrence | null;
  getOccurrenceByEventAndDate(eventId: number, date: string): EventOccurrence | null;
  listPendingOccurrencesBefore(fireAt: string): EventOccurrence[];
  listMissedOccurrences(): EventOccurrence[];
  updateOccurrence(id: number, patch: UpdateEventOccurrence): EventOccurrence | null;

  // GreetingDraft
  createDraft(draft: NewGreetingDraft): GreetingDraft;
  getDraftById(id: number): GreetingDraft | null;
  getDraftByOccurrence(occurrenceId: number): GreetingDraft | null;
  updateDraft(id: number, patch: UpdateGreetingDraft): GreetingDraft | null;

  // DispatchAttempt
  createDispatchAttempt(attempt: NewDispatchAttempt): DispatchAttempt;
  listAttemptsByDraft(draftId: number): DispatchAttempt[];
  purgeOldAttempts(olderThanUtc: string): number;
  purgeOldDrafts(olderThanUtc: string): number;

  // Preferences
  getPreferences(): Preferences | null;
  upsertPreferences(prefs: UpdatePreferences): Preferences;

  // Lifecycle
  wipe(): void;
  close(): void;
}
