import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryStorageAdapter } from '../../../src/lib/storage/in-memory-adapter.js';
import { DraftService } from '../../../src/services/draft-service.js';
import type { Contact } from '../../../src/lib/storage/port.js';
import type { Event } from '../../../src/models/event.js';
import type { EventOccurrence } from '../../../src/models/event-occurrence.js';
import type { Preferences } from '../../../src/models/preferences.js';

function makePrefs(): Preferences {
  return {
    id: 1,
    primary_language: 'en',
    default_tone: 'warm',
    lead_time_days: 1,
    same_day_reminder: 1,
    time_zone: 'UTC',
    belated_grace_days: 7,
    inference_enabled: 1,
    keychain_caching_enabled: 1,
    updated_at: '2026-01-01T00:00:00.000Z',
  };
}

describe('DraftService', () => {
  let storage: InMemoryStorageAdapter;
  let service: DraftService;
  let contact: Contact;
  let event: Event;
  let occurrence: EventOccurrence;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    service = new DraftService(storage);

    contact = storage.createContact({
      phone_e164: '+41791112233',
      display_name: 'Alice',
      relationship: 'friend',
      tone_override: null,
      language_override: null,
    });

    event = storage.createEvent({
      contact_id: contact.id,
      category: 'birthday',
      origin_date: '1990-06-14',
      origin_year_known: 1,
      recurrence: 'annual',
      notes: null,
      inferred: 0,
    });

    occurrence = storage.createOccurrence({
      event_id: event.id,
      occurrence_date: '2026-06-14',
      scheduled_fire_at: '2026-06-13T08:00:00.000Z',
      status: 'pending',
      fired_at: null,
    });
  });

  describe('generateDraft()', () => {
    it('produces a draft with a body containing the contact name', () => {
      const draft = service.generateDraft(occurrence, event, contact, makePrefs());
      expect(draft.body).toContain('Alice');
    });

    it('draft has status "proposed"', () => {
      const draft = service.generateDraft(occurrence, event, contact, makePrefs());
      expect(draft.status).toBe('proposed');
    });

    it('draft has the correct occurrence_id', () => {
      const draft = service.generateDraft(occurrence, event, contact, makePrefs());
      expect(draft.occurrence_id).toBe(occurrence.id);
    });

    it('draft uses the contact language when language_override is set', () => {
      const deContact = storage.createContact({
        phone_e164: '+41791112244',
        display_name: 'Hans',
        relationship: null,
        tone_override: null,
        language_override: 'de',
      });
      const deEvent = storage.createEvent({
        contact_id: deContact.id,
        category: 'birthday',
        origin_date: '1990-03-15',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      const deOccurrence = storage.createOccurrence({
        event_id: deEvent.id,
        occurrence_date: '2026-03-15',
        scheduled_fire_at: '2026-03-14T08:00:00.000Z',
        status: 'pending',
        fired_at: null,
      });
      const draft = service.generateDraft(deOccurrence, deEvent, deContact, makePrefs());
      expect(draft.language).toBe('de');
    });

    it('regenerates the draft (overwrites existing one) when called again for the same occurrence', () => {
      const draft1 = service.generateDraft(occurrence, event, contact, makePrefs());
      const draft2 = service.generateDraft(occurrence, event, contact, makePrefs());
      // Should be the same id (overwritten), not a new id
      expect(draft2.id).toBe(draft1.id);
      expect(draft2.status).toBe('proposed');
    });

    it('uses the prefs default_tone when contact has no tone_override', () => {
      const draft = service.generateDraft(occurrence, event, contact, makePrefs());
      expect(draft.tone).toBe('warm');
    });

    it('uses the contact tone_override when set', () => {
      const formalContact = storage.createContact({
        phone_e164: '+41791112255',
        display_name: 'Bob',
        relationship: null,
        tone_override: 'formal',
        language_override: null,
      });
      const formalEvent = storage.createEvent({
        contact_id: formalContact.id,
        category: 'birthday',
        origin_date: '1985-05-20',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      const formalOccurrence = storage.createOccurrence({
        event_id: formalEvent.id,
        occurrence_date: '2026-05-20',
        scheduled_fire_at: '2026-05-19T08:00:00.000Z',
        status: 'pending',
        fired_at: null,
      });
      const draft = service.generateDraft(formalOccurrence, formalEvent, formalContact, makePrefs());
      expect(draft.tone).toBe('formal');
    });
  });

  describe('approveDraft()', () => {
    it('transitions status to "approved"', () => {
      const draft = service.generateDraft(occurrence, event, contact, makePrefs());
      const approved = service.approveDraft(draft.id);
      expect(approved.status).toBe('approved');
    });

    it('throws when draft not found', () => {
      expect(() => service.approveDraft(9999)).toThrow('Draft not found');
    });
  });

  describe('editDraft()', () => {
    it('sets edited_body and transitions to "edited"', () => {
      const draft = service.generateDraft(occurrence, event, contact, makePrefs());
      const edited = service.editDraft(draft.id, 'Custom happy birthday!');
      expect(edited.edited_body).toBe('Custom happy birthday!');
      expect(edited.status).toBe('edited');
    });

    it('preserves the original body when edited_body is set', () => {
      const draft = service.generateDraft(occurrence, event, contact, makePrefs());
      const originalBody = draft.body;
      const edited = service.editDraft(draft.id, 'My custom text');
      expect(edited.body).toBe(originalBody);
    });

    it('throws when draft not found', () => {
      expect(() => service.editDraft(9999, 'text')).toThrow('Draft not found');
    });
  });

  describe('skipDraft()', () => {
    it('transitions status to "skipped"', () => {
      const draft = service.generateDraft(occurrence, event, contact, makePrefs());
      const skipped = service.skipDraft(draft.id);
      expect(skipped.status).toBe('skipped');
    });

    it('throws when draft not found', () => {
      expect(() => service.skipDraft(9999)).toThrow('Draft not found');
    });
  });

  describe('regenerateDraft()', () => {
    it('creates a new draft (overwrites existing) with proposed status', () => {
      const original = service.generateDraft(occurrence, event, contact, makePrefs());
      // Edit it first to change state
      service.editDraft(original.id, 'Custom text');
      // Regenerate should reset to proposed
      const regenerated = service.regenerateDraft(occurrence.id, event, contact, makePrefs());
      expect(regenerated.status).toBe('proposed');
      expect(regenerated.edited_body).toBeNull();
    });

    it('throws when occurrence not found', () => {
      expect(() =>
        service.regenerateDraft(9999, event, contact, makePrefs())
      ).toThrow('Occurrence not found');
    });

    it('regenerated draft still contains the contact name', () => {
      service.generateDraft(occurrence, event, contact, makePrefs());
      const regenerated = service.regenerateDraft(occurrence.id, event, contact, makePrefs());
      expect(regenerated.body).toContain('Alice');
    });
  });
});
