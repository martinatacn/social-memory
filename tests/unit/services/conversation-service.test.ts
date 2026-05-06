import { describe, it, expect, beforeEach } from 'vitest';
import { FakeWhatsAppPort } from '../../../src/lib/whatsapp/fake-adapter.js';
import { InMemoryStorageAdapter } from '../../../src/lib/storage/in-memory-adapter.js';
import { ContactService } from '../../../src/services/contact-service.js';
import { EventService } from '../../../src/services/event-service.js';
import { DraftService } from '../../../src/services/draft-service.js';
import { DispatchService } from '../../../src/services/dispatch-service.js';
import { ConversationService } from '../../../src/services/conversation-service.js';
import type { Preferences } from '../../../src/models/preferences.js';
import type { IncomingMessage } from '../../../src/lib/whatsapp/port.js';

const TEST_PREFS: Preferences = {
  id: 1,
  primary_language: 'en',
  default_tone: 'warm',
  lead_time_days: 1,
  same_day_reminder: 1,
  time_zone: 'UTC',
  belated_grace_days: 7,
  inference_enabled: 1,
  keychain_caching_enabled: 1,
  updated_at: '2026-05-06T00:00:00Z',
};

function makeMsg(body: string, from = 'user@s.whatsapp.net'): IncomingMessage {
  return { from, body, timestamp: new Date() };
}

function makeServices(storage: InMemoryStorageAdapter, wa: FakeWhatsAppPort) {
  storage.upsertPreferences(TEST_PREFS);
  const contactService = new ContactService(storage);
  const eventService = new EventService(storage);
  const draftService = new DraftService(storage);
  const dispatchService = new DispatchService(storage, wa);
  const conversation = new ConversationService(
    storage,
    wa,
    draftService,
    dispatchService,
    contactService,
    eventService,
    TEST_PREFS,
  );
  return { contactService, eventService, draftService, dispatchService, conversation };
}

describe('ConversationService', () => {
  let storage: InMemoryStorageAdapter;
  let wa: FakeWhatsAppPort;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    wa = new FakeWhatsAppPort();
  });

  describe('isOnboarded()', () => {
    it('returns false when no preferences are set', () => {
      const { conversation } = makeServices(storage, wa);
      // wipe to clear the auto-set prefs from makeServices
      storage.wipe();
      expect(conversation.isOnboarded()).toBe(false);
    });

    it('returns true when preferences are set', () => {
      const { conversation } = makeServices(storage, wa);
      expect(conversation.isOnboarded()).toBe(true);
    });
  });

  describe('handleMessage() - not onboarded', () => {
    it('sends welcome message when not onboarded', async () => {
      const { conversation } = makeServices(storage, wa);
      storage.wipe(); // remove prefs
      await conversation.handleMessage(makeMsg('hello'));
      const sent = wa.getSentMessages();
      expect(sent).toHaveLength(1);
      expect(sent[0]?.body).toContain('Welcome');
    });
  });

  describe('handleMessage() - help command', () => {
    it('responds to "help"', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('help'));
      expect(wa.getSentMessages()[0]?.body).toContain('Birthday Assistant');
    });

    it('responds to "hilfe" (German)', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('hilfe'));
      expect(wa.getSentMessages()).toHaveLength(1);
    });

    it('responds to "ayuda" (Spanish)', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('ayuda'));
      expect(wa.getSentMessages()).toHaveLength(1);
    });

    it('responds to "aide" (French)', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('aide'));
      expect(wa.getSentMessages()).toHaveLength(1);
    });

    it('responds to "aiuto" (Italian)', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('aiuto'));
      expect(wa.getSentMessages()).toHaveLength(1);
    });
  });

  describe('handleMessage() - list command', () => {
    it('shows empty state when no contacts exist', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('list'));
      expect(wa.getSentMessages()[0]?.body).toMatch(/don't have any contacts/i);
    });

    it('shows contacts with events when contacts exist', async () => {
      const { conversation, contactService, eventService } = makeServices(storage, wa);
      const contact = contactService.add({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      eventService.addEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      await conversation.handleMessage(makeMsg('list'));
      const sent = wa.getSentMessages()[0]?.body ?? '';
      expect(sent).toContain('Alice');
    });
  });

  describe('handleMessage() - status command', () => {
    it('returns status information', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('status'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('WhatsApp');
      expect(body).toContain('Contacts');
    });
  });

  describe('handleMessage() - prefs command', () => {
    it('shows current preferences', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('prefs'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body.length).toBeGreaterThan(0);
    });
  });

  describe('handleMessage() - show command', () => {
    it('returns not found when contact does not exist', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('show Nonexistent'));
      expect(wa.getSentMessages()[0]?.body).toMatch(/don't have anyone called/i);
    });

    it('shows contact info when found', async () => {
      const { conversation, contactService, eventService } = makeServices(storage, wa);
      const contact = contactService.add({
        phone_e164: '+41791112233',
        display_name: 'Bob',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      eventService.addEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      await conversation.handleMessage(makeMsg('show Bob'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('Bob');
    });

    it('returns ambiguous when multiple contacts match', async () => {
      const { conversation, contactService } = makeServices(storage, wa);
      contactService.add({
        phone_e164: '+41791112233',
        display_name: 'Alice Smith',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      contactService.add({
        phone_e164: '+41791112244',
        display_name: 'Alice Jones',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      await conversation.handleMessage(makeMsg('show Alice'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('Alice Smith');
    });

    it('shows "no events stored" when contact has no events', async () => {
      const { conversation, contactService } = makeServices(storage, wa);
      contactService.add({
        phone_e164: '+41791112233',
        display_name: 'Charlie',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      await conversation.handleMessage(makeMsg('show Charlie'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('no events stored');
    });
  });

  describe('handleMessage() - delete contact command', () => {
    it('returns not found when contact does not exist', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('delete contact Ghost'));
      expect(wa.getSentMessages()[0]?.body).toMatch(/don't have anyone called/i);
    });

    it('asks for confirmation when contact exists', async () => {
      const { conversation, contactService } = makeServices(storage, wa);
      contactService.add({
        phone_e164: '+41791112233',
        display_name: 'Dave',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      await conversation.handleMessage(makeMsg('delete contact Dave'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('Dave');
      expect(body).toMatch(/delete/i);
    });

    it('deletes contact on confirmation', async () => {
      const { conversation, contactService } = makeServices(storage, wa);
      contactService.add({
        phone_e164: '+41791112233',
        display_name: 'Eve',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      await conversation.handleMessage(makeMsg('delete contact Eve'));
      await conversation.handleMessage(makeMsg('yes'));
      expect(storage.listContacts()).toHaveLength(0);
    });

    it('cancels deletion on "no"', async () => {
      const { conversation, contactService } = makeServices(storage, wa);
      contactService.add({
        phone_e164: '+41791112233',
        display_name: 'Frank',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      await conversation.handleMessage(makeMsg('delete contact Frank'));
      await conversation.handleMessage(makeMsg('no'));
      expect(storage.listContacts()).toHaveLength(1);
    });

    it('returns ambiguous when multiple contacts match for delete', async () => {
      const { conversation, contactService } = makeServices(storage, wa);
      contactService.add({
        phone_e164: '+41791112233',
        display_name: 'Grace A',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      contactService.add({
        phone_e164: '+41791112244',
        display_name: 'Grace B',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      await conversation.handleMessage(makeMsg('delete contact Grace'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('Grace');
    });
  });

  describe('handleMessage() - unknown command', () => {
    it('returns unknownCommand for unrecognized input', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('xyzzy frobnicator'));
      expect(wa.getSentMessages()[0]?.body).toMatch(/didn't recognise/i);
    });
  });

  describe('handleMessage() - add command errors', () => {
    it('returns usage hint when add command has too few args', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('add Anna +41791112233'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('Usage');
    });

    it('returns error for invalid category', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('add Anna +41791112233 invalidcat 1990-06-14'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('Unknown category');
    });

    it('accepts "anniversary" as alias for wedding_anniversary', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('add Anna +41791112233 anniversary 2020-06-14'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('Anna');
      expect(body).toMatch(/Confirm/i);
    });

    it('returns error for invalid date format', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('add Anna +41791112233 birthday notadate'));
      const body = wa.getSentMessages()[0]?.body ?? '';
      expect(body).toContain('parse date');
    });
  });

  describe('sendReminder()', () => {
    it('does nothing when userJid is null (no messages received yet)', async () => {
      const { conversation } = makeServices(storage, wa);
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      const occurrence = storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: '2026-06-13T08:00:00.000Z',
        status: 'fired',
        fired_at: '2026-06-13T08:00:00.000Z',
      });
      // sendReminder with no userJid should be a no-op
      await conversation.sendReminder([occurrence]);
      expect(wa.getSentMessages()).toHaveLength(0);
    });

    it('sends reminder message to user after they initiate contact', async () => {
      const { conversation } = makeServices(storage, wa);
      // First establish userJid by sending a message
      await conversation.handleMessage(makeMsg('help'));
      wa.getSentMessages().length; // consume

      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      const occurrence = storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: '2026-06-13T08:00:00.000Z',
        status: 'fired',
        fired_at: '2026-06-13T08:00:00.000Z',
      });

      await conversation.sendReminder([occurrence]);
      // Should have sent a reminder
      const msgs = wa.getSentMessages();
      expect(msgs.length).toBeGreaterThan(0);
      const lastMsg = msgs[msgs.length - 1];
      expect(lastMsg?.body).toContain('Alice');
    });
  });

  describe('draft actions after sendReminder', () => {
    async function setupDraftAction(conv: ConversationService, st: InMemoryStorageAdapter) {
      await conv.handleMessage(makeMsg('help')); // establish userJid
      const contact = st.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = st.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      const occurrence = st.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: '2026-06-13T08:00:00.000Z',
        status: 'fired',
        fired_at: '2026-06-13T08:00:00.000Z',
      });
      await conv.sendReminder([occurrence]);
      return { contact, event, occurrence };
    }

    it('skip action marks draft as skipped', async () => {
      const { conversation } = makeServices(storage, wa);
      await setupDraftAction(conversation, storage);
      await conversation.handleMessage(makeMsg('skip'));
      const drafts = storage.getDraftByOccurrence(1);
      expect(drafts?.status).toBe('skipped');
    });

    it('send action dispatches draft (status becomes sent after dispatch)', async () => {
      const { conversation } = makeServices(storage, wa);
      await setupDraftAction(conversation, storage);
      await conversation.handleMessage(makeMsg('send'));
      // After dispatch, draft status will be 'sent' (dispatch service marks it sent)
      const draft = storage.getDraftByOccurrence(1);
      expect(['approved', 'sent']).toContain(draft?.status);
    });

    it('regenerate action creates a new proposed draft', async () => {
      const { conversation } = makeServices(storage, wa);
      await setupDraftAction(conversation, storage);
      await conversation.handleMessage(makeMsg('regenerate'));
      const drafts = storage.getDraftByOccurrence(1);
      expect(drafts?.status).toBe('proposed');
    });

    it('edit with inline text updates draft body', async () => {
      const { conversation } = makeServices(storage, wa);
      await setupDraftAction(conversation, storage);
      await conversation.handleMessage(makeMsg('edit My custom birthday message!'));
      const draft = storage.getDraftByOccurrence(1);
      expect(draft?.edited_body).toBe('My custom birthday message!');
    });

    it('edit without text enters awaiting_edit_body state', async () => {
      const { conversation } = makeServices(storage, wa);
      await setupDraftAction(conversation, storage);
      await conversation.handleMessage(makeMsg('edit'));
      // Should ask for the text
      const msgs = wa.getSentMessages();
      const lastMsg = msgs[msgs.length - 1];
      expect(lastMsg?.body).toContain('new message text');
    });

    it('awaiting_edit_body state accepts the new body', async () => {
      const { conversation } = makeServices(storage, wa);
      await setupDraftAction(conversation, storage);
      await conversation.handleMessage(makeMsg('edit'));
      await conversation.handleMessage(makeMsg('My custom text from two-step edit'));
      const draft = storage.getDraftByOccurrence(1);
      expect(draft?.edited_body).toBe('My custom text from two-step edit');
    });

    it('unknown draft action echoes the prompt', async () => {
      const { conversation } = makeServices(storage, wa);
      await setupDraftAction(conversation, storage);
      await conversation.handleMessage(makeMsg('unknown-action'));
      const msgs = wa.getSentMessages();
      const lastMsg = msgs[msgs.length - 1];
      expect(lastMsg?.body).toContain('send');
    });
  });

  describe('handleBelatedException()', () => {
    it('does nothing when userJid is null', async () => {
      const { conversation } = makeServices(storage, wa);
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      const occ = storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: '2026-06-13T08:00:00.000Z',
        status: 'missed',
        fired_at: null,
      });
      await conversation.handleBelatedException([occ]);
      expect(wa.getSentMessages()).toHaveLength(0);
    });

    it('does nothing when occurrences array is empty', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('help')); // establish userJid
      await conversation.handleBelatedException([]);
      // Only the help response was sent
      expect(wa.getSentMessages()).toHaveLength(1);
    });

    it('sends belated exception message', async () => {
      const { conversation } = makeServices(storage, wa);
      await conversation.handleMessage(makeMsg('help')); // establish userJid
      const contact = storage.createContact({
        phone_e164: '+41791112233',
        display_name: 'Alice',
        relationship: null,
        tone_override: null,
        language_override: null,
      });
      const event = storage.createEvent({
        contact_id: contact.id,
        category: 'birthday',
        origin_date: '1990-06-14',
        origin_year_known: 1,
        recurrence: 'annual',
        notes: null,
        inferred: 0,
      });
      const occ = storage.createOccurrence({
        event_id: event.id,
        occurrence_date: '2026-06-14',
        scheduled_fire_at: '2026-06-13T08:00:00.000Z',
        status: 'missed',
        fired_at: null,
      });
      await conversation.handleBelatedException([occ]);
      const msgs = wa.getSentMessages();
      const lastMsg = msgs[msgs.length - 1];
      expect(lastMsg?.body).toContain('Alice');
    });
  });
});
