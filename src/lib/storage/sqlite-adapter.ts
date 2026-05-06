import Database from 'better-sqlite3-multiple-ciphers';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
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

const MIGRATIONS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  'migrations',
);

function nowUtc(): string {
  return DateTime.utc().toISO();
}

export class SqlCipherStorageAdapter implements StoragePort {
  private readonly db: Database.Database;

  constructor(dbPath: string, hexKey: string) {
    this.db = new Database(dbPath);
    this.db.pragma(`key = "x'${hexKey}'"`);
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('journal_mode = WAL');
    this.runMigrations();
  }

  private runMigrations(): void {
    const currentVersion = this.getCurrentSchemaVersion();
    const migrationFiles = readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of migrationFiles) {
      const match = file.match(/^(\d+)/);
      if (match === null) continue;
      const fileVersion = parseInt(match[1] ?? '0', 10);
      if (fileVersion <= currentVersion) continue;

      const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf-8');
      this.db.exec(sql);
    }
  }

  private getCurrentSchemaVersion(): number {
    try {
      const row = this.db
        .prepare<[], { version: number }>('SELECT version FROM schema_version ORDER BY version DESC LIMIT 1')
        .get();
      return row?.version ?? 0;
    } catch {
      return 0;
    }
  }

  // ---------------------------------------------------------------------------
  // Contact
  // ---------------------------------------------------------------------------

  createContact(contact: NewContact): Contact {
    const now = nowUtc();
    const stmt = this.db.prepare<
      [string, string, string | null, string | null, string | null, string, string],
      Contact
    >(
      `INSERT INTO contact (phone_e164, display_name, relationship, tone_override, language_override, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
    );
    return stmt.get(
      contact.phone_e164,
      contact.display_name,
      contact.relationship ?? null,
      contact.tone_override ?? null,
      contact.language_override ?? null,
      now,
      now,
    ) as Contact;
  }

  getContactById(id: number): Contact | null {
    return (
      this.db
        .prepare<[number], Contact>('SELECT * FROM contact WHERE id = ?')
        .get(id) ?? null
    );
  }

  getContactByPhone(phone: string): Contact | null {
    return (
      this.db
        .prepare<[string], Contact>('SELECT * FROM contact WHERE phone_e164 = ?')
        .get(phone) ?? null
    );
  }

  listContacts(): Contact[] {
    return this.db
      .prepare<[], Contact>('SELECT * FROM contact ORDER BY display_name COLLATE NOCASE')
      .all();
  }

  updateContact(id: number, patch: UpdateContact): Contact | null {
    const now = nowUtc();
    const sets: string[] = [];
    const values: unknown[] = [];

    if (patch.phone_e164 !== undefined) { sets.push('phone_e164 = ?'); values.push(patch.phone_e164); }
    if (patch.display_name !== undefined) { sets.push('display_name = ?'); values.push(patch.display_name); }
    if (patch.relationship !== undefined) { sets.push('relationship = ?'); values.push(patch.relationship); }
    if (patch.tone_override !== undefined) { sets.push('tone_override = ?'); values.push(patch.tone_override); }
    if (patch.language_override !== undefined) { sets.push('language_override = ?'); values.push(patch.language_override); }

    if (sets.length === 0) return this.getContactById(id);

    sets.push('updated_at = ?');
    values.push(now, id);

    const stmt = this.db.prepare<unknown[], Contact>(
      `UPDATE contact SET ${sets.join(', ')} WHERE id = ? RETURNING *`,
    );
    return stmt.get(...values) ?? null;
  }

  deleteContact(id: number): boolean {
    const result = this.db
      .prepare<[number]>('DELETE FROM contact WHERE id = ?')
      .run(id);
    return result.changes > 0;
  }

  // ---------------------------------------------------------------------------
  // Event
  // ---------------------------------------------------------------------------

  createEvent(event: NewEvent): Event {
    const now = nowUtc();
    const stmt = this.db.prepare<
      [number, string, string, number, string, string | null, number, string, string],
      Event
    >(
      `INSERT INTO event (contact_id, category, origin_date, origin_year_known, recurrence, notes, inferred, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
    );
    return stmt.get(
      event.contact_id,
      event.category,
      event.origin_date,
      event.origin_year_known,
      event.recurrence,
      event.notes ?? null,
      event.inferred,
      now,
      now,
    ) as Event;
  }

  getEventById(id: number): Event | null {
    return (
      this.db
        .prepare<[number], Event>('SELECT * FROM event WHERE id = ?')
        .get(id) ?? null
    );
  }

  listEventsByContact(contactId: number): Event[] {
    return this.db
      .prepare<[number], Event>('SELECT * FROM event WHERE contact_id = ? ORDER BY origin_date')
      .all(contactId);
  }

  listAllEvents(): Event[] {
    return this.db
      .prepare<[], Event>('SELECT * FROM event ORDER BY origin_date')
      .all();
  }

  updateEvent(id: number, patch: UpdateEvent): Event | null {
    const now = nowUtc();
    const sets: string[] = [];
    const values: unknown[] = [];

    if (patch.category !== undefined) { sets.push('category = ?'); values.push(patch.category); }
    if (patch.origin_date !== undefined) { sets.push('origin_date = ?'); values.push(patch.origin_date); }
    if (patch.origin_year_known !== undefined) { sets.push('origin_year_known = ?'); values.push(patch.origin_year_known); }
    if (patch.recurrence !== undefined) { sets.push('recurrence = ?'); values.push(patch.recurrence); }
    if (patch.notes !== undefined) { sets.push('notes = ?'); values.push(patch.notes); }
    if (patch.inferred !== undefined) { sets.push('inferred = ?'); values.push(patch.inferred); }

    if (sets.length === 0) return this.getEventById(id);

    sets.push('updated_at = ?');
    values.push(now, id);

    const stmt = this.db.prepare<unknown[], Event>(
      `UPDATE event SET ${sets.join(', ')} WHERE id = ? RETURNING *`,
    );
    return stmt.get(...values) ?? null;
  }

  deleteEvent(id: number): boolean {
    const result = this.db
      .prepare<[number]>('DELETE FROM event WHERE id = ?')
      .run(id);
    return result.changes > 0;
  }

  // ---------------------------------------------------------------------------
  // EventOccurrence
  // ---------------------------------------------------------------------------

  createOccurrence(occurrence: NewEventOccurrence): EventOccurrence {
    const now = nowUtc();
    const stmt = this.db.prepare<
      [number, string, string, string, string | null, string, string],
      EventOccurrence
    >(
      `INSERT INTO event_occurrence (event_id, occurrence_date, scheduled_fire_at, status, fired_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
    );
    return stmt.get(
      occurrence.event_id,
      occurrence.occurrence_date,
      occurrence.scheduled_fire_at,
      occurrence.status,
      occurrence.fired_at ?? null,
      now,
      now,
    ) as EventOccurrence;
  }

  getOccurrenceById(id: number): EventOccurrence | null {
    return (
      this.db
        .prepare<[number], EventOccurrence>('SELECT * FROM event_occurrence WHERE id = ?')
        .get(id) ?? null
    );
  }

  getOccurrenceByEventAndDate(eventId: number, date: string): EventOccurrence | null {
    return (
      this.db
        .prepare<[number, string], EventOccurrence>(
          'SELECT * FROM event_occurrence WHERE event_id = ? AND occurrence_date = ?',
        )
        .get(eventId, date) ?? null
    );
  }

  listPendingOccurrencesBefore(fireAt: string): EventOccurrence[] {
    return this.db
      .prepare<[string], EventOccurrence>(
        `SELECT * FROM event_occurrence
         WHERE status = 'pending' AND scheduled_fire_at <= ?
         ORDER BY scheduled_fire_at`,
      )
      .all(fireAt);
  }

  listMissedOccurrences(): EventOccurrence[] {
    return this.db
      .prepare<[], EventOccurrence>(
        `SELECT * FROM event_occurrence
         WHERE status = 'missed'
         ORDER BY scheduled_fire_at`,
      )
      .all();
  }

  updateOccurrence(id: number, patch: UpdateEventOccurrence): EventOccurrence | null {
    const now = nowUtc();
    const sets: string[] = [];
    const values: unknown[] = [];

    if (patch.status !== undefined) { sets.push('status = ?'); values.push(patch.status); }
    if (patch.fired_at !== undefined) { sets.push('fired_at = ?'); values.push(patch.fired_at); }
    if (patch.scheduled_fire_at !== undefined) { sets.push('scheduled_fire_at = ?'); values.push(patch.scheduled_fire_at); }
    if (patch.occurrence_date !== undefined) { sets.push('occurrence_date = ?'); values.push(patch.occurrence_date); }

    if (sets.length === 0) return this.getOccurrenceById(id);

    sets.push('updated_at = ?');
    values.push(now, id);

    const stmt = this.db.prepare<unknown[], EventOccurrence>(
      `UPDATE event_occurrence SET ${sets.join(', ')} WHERE id = ? RETURNING *`,
    );
    return stmt.get(...values) ?? null;
  }

  // ---------------------------------------------------------------------------
  // GreetingDraft
  // ---------------------------------------------------------------------------

  createDraft(draft: NewGreetingDraft): GreetingDraft {
    const now = nowUtc();
    const stmt = this.db.prepare<
      [number, string, string, string, string, string, string | null, string, string],
      GreetingDraft
    >(
      `INSERT INTO greeting_draft (occurrence_id, language, tone, template_variant_id, body, status, edited_body, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
    );
    return stmt.get(
      draft.occurrence_id,
      draft.language,
      draft.tone,
      draft.template_variant_id,
      draft.body,
      draft.status,
      draft.edited_body ?? null,
      now,
      now,
    ) as GreetingDraft;
  }

  getDraftById(id: number): GreetingDraft | null {
    return (
      this.db
        .prepare<[number], GreetingDraft>('SELECT * FROM greeting_draft WHERE id = ?')
        .get(id) ?? null
    );
  }

  getDraftByOccurrence(occurrenceId: number): GreetingDraft | null {
    return (
      this.db
        .prepare<[number], GreetingDraft>(
          'SELECT * FROM greeting_draft WHERE occurrence_id = ?',
        )
        .get(occurrenceId) ?? null
    );
  }

  updateDraft(id: number, patch: UpdateGreetingDraft): GreetingDraft | null {
    const now = nowUtc();
    const sets: string[] = [];
    const values: unknown[] = [];

    if (patch.status !== undefined) { sets.push('status = ?'); values.push(patch.status); }
    if (patch.body !== undefined) { sets.push('body = ?'); values.push(patch.body); }
    if (patch.edited_body !== undefined) { sets.push('edited_body = ?'); values.push(patch.edited_body); }
    if (patch.language !== undefined) { sets.push('language = ?'); values.push(patch.language); }
    if (patch.tone !== undefined) { sets.push('tone = ?'); values.push(patch.tone); }
    if (patch.template_variant_id !== undefined) { sets.push('template_variant_id = ?'); values.push(patch.template_variant_id); }

    if (sets.length === 0) return this.getDraftById(id);

    sets.push('updated_at = ?');
    values.push(now, id);

    const stmt = this.db.prepare<unknown[], GreetingDraft>(
      `UPDATE greeting_draft SET ${sets.join(', ')} WHERE id = ? RETURNING *`,
    );
    return stmt.get(...values) ?? null;
  }

  // ---------------------------------------------------------------------------
  // DispatchAttempt
  // ---------------------------------------------------------------------------

  createDispatchAttempt(attempt: NewDispatchAttempt): DispatchAttempt {
    const stmt = this.db.prepare<
      [number, number, string, string | null, string, string | null, string | null],
      DispatchAttempt
    >(
      `INSERT INTO dispatch_attempt (draft_id, attempt_number, started_at, completed_at, outcome, error_class, error_detail)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       RETURNING *`,
    );
    return stmt.get(
      attempt.draft_id,
      attempt.attempt_number,
      attempt.started_at,
      attempt.completed_at ?? null,
      attempt.outcome,
      attempt.error_class ?? null,
      attempt.error_detail ?? null,
    ) as DispatchAttempt;
  }

  listAttemptsByDraft(draftId: number): DispatchAttempt[] {
    return this.db
      .prepare<[number], DispatchAttempt>(
        'SELECT * FROM dispatch_attempt WHERE draft_id = ? ORDER BY attempt_number',
      )
      .all(draftId);
  }

  purgeOldAttempts(olderThanUtc: string): number {
    const result = this.db
      .prepare<[string]>(
        `DELETE FROM dispatch_attempt WHERE started_at < ?`,
      )
      .run(olderThanUtc);
    return result.changes;
  }

  purgeOldDrafts(olderThanUtc: string): number {
    // Delete drafts (and cascade attempts) for terminal occurrences with fired_at < cutoff
    const result = this.db
      .prepare<[string]>(
        `DELETE FROM greeting_draft
         WHERE occurrence_id IN (
           SELECT id FROM event_occurrence
           WHERE status IN ('sent','sent_late','skipped','failed_after_retries','missed')
             AND fired_at IS NOT NULL
             AND fired_at < ?
         )`,
      )
      .run(olderThanUtc);
    return result.changes;
  }

  // ---------------------------------------------------------------------------
  // Preferences
  // ---------------------------------------------------------------------------

  getPreferences(): Preferences | null {
    return (
      this.db
        .prepare<[], Preferences>('SELECT * FROM preferences WHERE id = 1')
        .get() ?? null
    );
  }

  upsertPreferences(prefs: UpdatePreferences): Preferences {
    const now = nowUtc();
    const existing = this.getPreferences();

    if (existing === null) {
      const stmt = this.db.prepare<
        [string, string, number, number, string, number, number, number, string],
        Preferences
      >(
        `INSERT INTO preferences (id, primary_language, default_tone, lead_time_days, same_day_reminder, time_zone, belated_grace_days, inference_enabled, keychain_caching_enabled, updated_at)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`,
      );
      return stmt.get(
        prefs.primary_language ?? 'en',
        prefs.default_tone ?? 'warm',
        prefs.lead_time_days ?? 1,
        prefs.same_day_reminder ?? 1,
        prefs.time_zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        prefs.belated_grace_days ?? 7,
        prefs.inference_enabled ?? 1,
        prefs.keychain_caching_enabled ?? 1,
        now,
      ) as Preferences;
    }

    const sets: string[] = [];
    const values: unknown[] = [];

    if (prefs.primary_language !== undefined) { sets.push('primary_language = ?'); values.push(prefs.primary_language); }
    if (prefs.default_tone !== undefined) { sets.push('default_tone = ?'); values.push(prefs.default_tone); }
    if (prefs.lead_time_days !== undefined) { sets.push('lead_time_days = ?'); values.push(prefs.lead_time_days); }
    if (prefs.same_day_reminder !== undefined) { sets.push('same_day_reminder = ?'); values.push(prefs.same_day_reminder); }
    if (prefs.time_zone !== undefined) { sets.push('time_zone = ?'); values.push(prefs.time_zone); }
    if (prefs.belated_grace_days !== undefined) { sets.push('belated_grace_days = ?'); values.push(prefs.belated_grace_days); }
    if (prefs.inference_enabled !== undefined) { sets.push('inference_enabled = ?'); values.push(prefs.inference_enabled); }
    if (prefs.keychain_caching_enabled !== undefined) { sets.push('keychain_caching_enabled = ?'); values.push(prefs.keychain_caching_enabled); }

    if (sets.length === 0) return existing;

    sets.push('updated_at = ?');
    values.push(now);

    const stmt = this.db.prepare<unknown[], Preferences>(
      `UPDATE preferences SET ${sets.join(', ')} WHERE id = 1 RETURNING *`,
    );
    return stmt.get(...values) as Preferences;
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  wipe(): void {
    this.db.exec(`
      DROP TABLE IF EXISTS dispatch_attempt;
      DROP TABLE IF EXISTS greeting_draft;
      DROP TABLE IF EXISTS event_occurrence;
      DROP TABLE IF EXISTS event;
      DROP TABLE IF EXISTS contact;
      DROP TABLE IF EXISTS preferences;
      DROP TABLE IF EXISTS schema_version;
    `);
  }

  close(): void {
    this.db.close();
  }
}
