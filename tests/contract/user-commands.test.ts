import { describe, it, expect, beforeEach } from 'vitest';
import { FakeWhatsAppPort } from '../../src/lib/whatsapp/fake-adapter.js';
import { InMemoryStorageAdapter } from '../../src/lib/storage/in-memory-adapter.js';
import { ContactService } from '../../src/services/contact-service.js';
import { EventService } from '../../src/services/event-service.js';
import { DraftService } from '../../src/services/draft-service.js';
import { DispatchService } from '../../src/services/dispatch-service.js';
import { ConversationService } from '../../src/services/conversation-service.js';
import type { Preferences } from '../../src/models/preferences.js';
import type { IncomingMessage } from '../../src/lib/whatsapp/port.js';

const TEST_PREFS: Preferences = {
  id: 1,
  primary_language: 'en',
  default_tone: 'warm',
  lead_time_days: 1,
  same_day_reminder: 1,
  time_zone: 'Europe/Zurich',
  belated_grace_days: 7,
  inference_enabled: 1,
  keychain_caching_enabled: 1,
  updated_at: '2026-05-06T00:00:00Z',
};

function makeMsg(body: string, from = 'user@s.whatsapp.net'): IncomingMessage {
  return {
    from,
    body,
    timestamp: new Date(),
    messageId: `msg-${Date.now()}-${Math.random()}`,
  };
}

function makeServices(storage: InMemoryStorageAdapter, wa: FakeWhatsAppPort) {
  // Pre-seed preferences so the onboarding gate is bypassed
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

// ---------------------------------------------------------------------------
// add command — happy path
// ---------------------------------------------------------------------------
describe('add command — happy path', () => {
  let storage: InMemoryStorageAdapter;
  let wa: FakeWhatsAppPort;

  beforeEach(() => {
    storage = new InMemoryStorageAdapter();
    wa = new FakeWhatsAppPort();
  });

  it('creates a contact and event after two-step confirmation', async () => {
    const { conversation } = makeServices(storage, wa);

    // Step 1: issue the add command
    await conversation.handleMessage(makeMsg('add Anna +41791112233 birthday 1990-06-14'));

    const sentAfterCmd = wa.getSentMessages();
    expect(sentAfterCmd).toHaveLength(1);
    // Should contain a confirmation message
    const confirmMsg = sentAfterCmd[0];
    expect(confirmMsg?.body).toMatch(/Anna/);
    expect(confirmMsg?.body).toMatch(/\+41791112233/);
    expect(confirmMsg?.body).toMatch(/Confirm/i);

    // No contact or event saved yet
    expect(storage.listContacts()).toHaveLength(0);

    // Step 2: confirm
    await conversation.handleMessage(makeMsg('yes'));

    // Contact and event should now be persisted
    const contacts = storage.listContacts();
    expect(contacts).toHaveLength(1);
    expect(contacts[0]?.display_name).toBe('Anna');
    expect(contacts[0]?.phone_e164).toBe('+41791112233');

    const events = storage.listAllEvents();
    expect(events).toHaveLength(1);
    expect(events[0]?.category).toBe('birthday');
    expect(events[0]?.origin_date).toBe('1990-06-14');

    // Should have sent success message
    const sentAfterConfirm = wa.getSentMessages();
    expect(sentAfterConfirm).toHaveLength(2);
    expect(sentAfterConfirm[1]?.body).toMatch(/Saved/i);
  });

  it('does not save the contact if the user cancels', async () => {
    const { conversation } = makeServices(storage, wa);

    await conversation.handleMessage(makeMsg('add Bob +41792223344 birthday 1985-03-20'));
    await conversation.handleMessage(makeMsg('no'));

    expect(storage.listContacts()).toHaveLength(0);
    const sent = wa.getSentMessages();
    expect(sent[1]?.body).toMatch(/cancel/i);
  });
});

// ---------------------------------------------------------------------------
// list command — empty state
// ---------------------------------------------------------------------------
describe('list command — empty state', () => {
  it('returns the empty-state reply when no contacts exist', async () => {
    const storage = new InMemoryStorageAdapter();
    const wa = new FakeWhatsAppPort();
    const { conversation } = makeServices(storage, wa);

    await conversation.handleMessage(makeMsg('list'));

    const sent = wa.getSentMessages();
    expect(sent).toHaveLength(1);
    // Should match the listEmpty string
    expect(sent[0]?.body).toMatch(/don't have any contacts yet/i);
  });
});

// ---------------------------------------------------------------------------
// invalid phone
// ---------------------------------------------------------------------------
describe('add command — invalid phone', () => {
  it('returns invalidPhone reply for a malformed number', async () => {
    const storage = new InMemoryStorageAdapter();
    const wa = new FakeWhatsAppPort();
    const { conversation } = makeServices(storage, wa);

    await conversation.handleMessage(makeMsg('add Charlie notaphone birthday 1990-01-01'));

    const sent = wa.getSentMessages();
    expect(sent).toHaveLength(1);
    // Should contain the invalidPhone message
    expect(sent[0]?.body).toMatch(/valid international number/i);

    // No state should be pending / no contact created
    expect(storage.listContacts()).toHaveLength(0);
  });

  it('returns invalidPhone reply for a number missing the + prefix', async () => {
    const storage = new InMemoryStorageAdapter();
    const wa = new FakeWhatsAppPort();
    const { conversation } = makeServices(storage, wa);

    await conversation.handleMessage(makeMsg('add Dana 0041791234567 birthday 1992-07-04'));

    const sent = wa.getSentMessages();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.body).toMatch(/valid international number/i);
  });
});

// ---------------------------------------------------------------------------
// duplicate phone
// ---------------------------------------------------------------------------
describe('add command — duplicate phone', () => {
  it('returns duplicatePhone reply when phone already exists', async () => {
    const storage = new InMemoryStorageAdapter();
    const wa = new FakeWhatsAppPort();
    const { conversation, contactService } = makeServices(storage, wa);

    // Pre-seed a contact
    contactService.add({
      display_name: 'Eve (existing)',
      phone_e164: '+41799876543',
      relationship: null,
      tone_override: null,
      language_override: null,
    });

    await conversation.handleMessage(makeMsg('add Eve Duplicate +41799876543 birthday 2000-01-01'));

    const sent = wa.getSentMessages();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.body).toMatch(/already know a contact/i);
    expect(sent[0]?.body).toMatch(/Eve \(existing\)/);
  });
});

// ---------------------------------------------------------------------------
// help command
// ---------------------------------------------------------------------------
describe('help command', () => {
  it('replies with the help text', async () => {
    const storage = new InMemoryStorageAdapter();
    const wa = new FakeWhatsAppPort();
    const { conversation } = makeServices(storage, wa);

    await conversation.handleMessage(makeMsg('help'));

    const sent = wa.getSentMessages();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.body).toMatch(/add/i);
    expect(sent[0]?.body).toMatch(/list/i);
  });
});

// ---------------------------------------------------------------------------
// No state change without confirmation
// ---------------------------------------------------------------------------
describe('state-change guard', () => {
  it('does not persist the contact before the user confirms', async () => {
    const storage = new InMemoryStorageAdapter();
    const wa = new FakeWhatsAppPort();
    const { conversation } = makeServices(storage, wa);

    await conversation.handleMessage(makeMsg('add Frank +41793334455 birthday 1980-12-25'));

    // After the command — no contact yet
    expect(storage.listContacts()).toHaveLength(0);

    // After confirm — contact appears
    await conversation.handleMessage(makeMsg('yes'));
    expect(storage.listContacts()).toHaveLength(1);
  });
});
