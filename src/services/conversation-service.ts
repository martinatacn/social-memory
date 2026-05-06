import { DateTime } from 'luxon';
import type { StoragePort } from '../lib/storage/port.js';
import type { WhatsAppPort, IncomingMessage } from '../lib/whatsapp/port.js';
import type { DraftService } from './draft-service.js';
import type { DispatchService } from './dispatch-service.js';
import type { ContactService } from './contact-service.js';
import type { EventService } from './event-service.js';
import type { Preferences } from '../models/preferences.js';
import type { EventOccurrence } from '../models/event-occurrence.js';
import type { Language } from '../lib/storage/port.js';
import { getStrings } from '../i18n/index.js';
import { parseOriginDate } from '../models/event.js';
import type { EventCategory } from '../i18n/types.js';

interface PendingApproval {
  draftIds: number[];
  occurrenceIds: number[];
  eventIds: number[];
  contactIds: number[];
  /** awaiting_confirm: initial add flow; awaiting_draft_action: reminder flow; awaiting_delete_confirm */
  phase:
    | 'awaiting_add_confirm'
    | 'awaiting_draft_action'
    | 'awaiting_delete_confirm'
    | 'awaiting_edit_body';
  /** Stored for the add-confirm flow */
  pendingContactInput?: {
    display_name: string;
    phone_e164: string;
    category: EventCategory;
    date: string;
    relationship: string | null;
  };
  pendingDeleteContactId?: number;
  pendingEditDraftId?: number;
}

const CONFIRM_TOKENS = new Set(['yes', 'y', '1', '✅', 'confirm', 'ok', 'ja', 'si', 'oui', 'sì']);
const CANCEL_TOKENS = new Set(['no', 'n', 'cancel', 'nein', 'non']);

function isConfirm(text: string): boolean {
  return CONFIRM_TOKENS.has(text.toLowerCase().trim());
}

function isCancel(text: string): boolean {
  return CANCEL_TOKENS.has(text.toLowerCase().trim());
}

export class ConversationService {
  private readonly storage: StoragePort;
  private readonly whatsapp: WhatsAppPort;
  private readonly draftService: DraftService;
  private readonly dispatchService: DispatchService;
  private readonly contactService: ContactService;
  private readonly eventService: EventService;
  private prefs: Preferences;

  /** Pending confirmations keyed by sender JID */
  private readonly pendingApprovals = new Map<string, PendingApproval>();

  /** User JID — we learn it from the first incoming message */
  private userJid: string | null = null;

  constructor(
    storage: StoragePort,
    whatsapp: WhatsAppPort,
    draftService: DraftService,
    dispatchService: DispatchService,
    contactService: ContactService,
    eventService: EventService,
    prefs: Preferences,
  ) {
    this.storage = storage;
    this.whatsapp = whatsapp;
    this.draftService = draftService;
    this.dispatchService = dispatchService;
    this.contactService = contactService;
    this.eventService = eventService;
    this.prefs = prefs;

    this.whatsapp.onMessage((msg) => {
      void this.handleMessage(msg);
    });
  }

  isOnboarded(): boolean {
    return this.storage.getPreferences() !== null;
  }

  /**
   * Main message router.
   */
  async handleMessage(msg: IncomingMessage): Promise<void> {
    this.userJid = msg.from;
    const text = msg.body.trim();
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    // Onboarding gate
    if (!this.isOnboarded()) {
      await this.whatsapp.sendText(msg.from, s.onboarding.welcome);
      return;
    }

    // Check for pending approval state
    const pending = this.pendingApprovals.get(msg.from);
    if (pending !== undefined) {
      await this.handlePendingState(msg, pending, text);
      return;
    }

    // Route by command
    const lower = text.toLowerCase();

    if (lower === 'help' || lower === 'hilfe' || lower === 'aiuto' || lower === 'aide' || lower === 'ayuda') {
      await this.whatsapp.sendText(msg.from, s.help);
      return;
    }

    if (lower === 'list') {
      await this.handleList(msg.from);
      return;
    }

    if (lower === 'status') {
      await this.handleStatus(msg.from);
      return;
    }

    if (lower === 'prefs') {
      await this.handlePrefs(msg.from);
      return;
    }

    if (lower.startsWith('show ')) {
      await this.handleShow(msg.from, text.slice(5).trim());
      return;
    }

    if (lower.startsWith('add ')) {
      await this.handleAdd(msg.from, text.slice(4).trim());
      return;
    }

    if (lower.startsWith('delete contact ')) {
      await this.handleDeleteContact(msg.from, text.slice(15).trim());
      return;
    }

    await this.whatsapp.sendText(msg.from, s.unknownCommand);
  }

  /**
   * Called by SchedulerService when occurrences need to fire.
   */
  async sendReminder(occurrences: EventOccurrence[]): Promise<void> {
    if (this.userJid === null) return;

    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    const draftIds: number[] = [];
    const occurrenceIds: number[] = [];
    const eventIds: number[] = [];
    const contactIds: number[] = [];
    const parts: string[] = [];

    const firstOcc = occurrences[0];
    const occDate = firstOcc?.occurrence_date ?? DateTime.now().toISODate() ?? '';

    if (occurrences.length > 1) {
      parts.push(s.reminder.multiHeader(occurrences.length, occDate));
    }

    for (const occ of occurrences) {
      const event = this.storage.getEventById(occ.event_id);
      if (event === null) continue;

      const contact = this.storage.getContactById(event.contact_id);
      if (contact === null) continue;

      const draft = this.draftService.generateDraft(occ, event, contact, this.prefs);

      if (occurrences.length === 1) {
        parts.push(s.reminder.header(contact.display_name, event.category, occ.occurrence_date));
      } else {
        parts.push(`**${contact.display_name}** (${event.category.replace('_', ' ')}):`);
      }

      parts.push(s.reminder.draft(draft.body));

      draftIds.push(draft.id);
      occurrenceIds.push(occ.id);
      eventIds.push(event.id);
      contactIds.push(contact.id);
    }

    parts.push(s.reminder.prompt);

    await this.whatsapp.sendText(this.userJid, parts.join('\n'));

    this.pendingApprovals.set(this.userJid, {
      draftIds,
      occurrenceIds,
      eventIds,
      contactIds,
      phase: 'awaiting_draft_action',
    });
  }

  // ---------------------------------------------------------------------------
  // Pending state machine
  // ---------------------------------------------------------------------------

  private async handlePendingState(
    msg: IncomingMessage,
    pending: PendingApproval,
    text: string,
  ): Promise<void> {
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    switch (pending.phase) {
      case 'awaiting_add_confirm': {
        if (isConfirm(text)) {
          await this.confirmAdd(msg.from, pending);
        } else {
          this.pendingApprovals.delete(msg.from);
          await this.whatsapp.sendText(msg.from, 'Cancelled.');
        }
        return;
      }

      case 'awaiting_draft_action': {
        await this.handleDraftAction(msg.from, pending, text);
        return;
      }

      case 'awaiting_delete_confirm': {
        if (isConfirm(text)) {
          const contactId = pending.pendingDeleteContactId;
          if (contactId !== undefined) {
            const contact = this.storage.getContactById(contactId);
            const name = contact?.display_name ?? 'Contact';
            this.contactService.delete(contactId);
            this.pendingApprovals.delete(msg.from);
            await this.whatsapp.sendText(msg.from, s.contact.deleteSuccess(name));
          }
        } else {
          this.pendingApprovals.delete(msg.from);
          await this.whatsapp.sendText(msg.from, 'Cancelled.');
        }
        return;
      }

      case 'awaiting_edit_body': {
        const draftId = pending.pendingEditDraftId;
        if (draftId !== undefined) {
          const draft = this.draftService.editDraft(draftId, text);
          this.pendingApprovals.delete(msg.from);
          await this.whatsapp.sendText(
            msg.from,
            `Draft updated. Reply \`send\` to send or \`skip\` to cancel.\n${s.reminder.draft(draft.edited_body ?? draft.body)}`,
          );
          // Put back into draft action (remove pendingEditDraftId)
          const { pendingEditDraftId: _r, ...restPending } = pending;
          void _r;
          this.pendingApprovals.set(msg.from, {
            ...restPending,
            phase: 'awaiting_draft_action',
          });
        }
        return;
      }
    }
  }

  private async handleDraftAction(
    jid: string,
    pending: PendingApproval,
    text: string,
  ): Promise<void> {
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);
    const lower = text.toLowerCase().trim();

    if (lower === 'send') {
      // Approve and dispatch all drafts in this group
      for (let i = 0; i < pending.draftIds.length; i++) {
        const draftId = pending.draftIds[i];
        const contactId = pending.contactIds[i];
        if (draftId === undefined || contactId === undefined) continue;

        this.draftService.approveDraft(draftId);
        const contact = this.storage.getContactById(contactId);
        if (contact === null) continue;

        await this.dispatchService.dispatch(draftId, contact.phone_e164);
        await this.whatsapp.sendText(jid, s.reminder.sendSuccess(contact.display_name));
      }
      this.pendingApprovals.delete(jid);
      return;
    }

    if (lower === 'skip') {
      for (const draftId of pending.draftIds) {
        this.draftService.skipDraft(draftId);
        const draft = this.storage.getDraftById(draftId);
        if (draft !== null) {
          this.storage.updateOccurrence(draft.occurrence_id, { status: 'skipped' });
        }
      }
      this.pendingApprovals.delete(jid);
      await this.whatsapp.sendText(jid, s.reminder.skipped);
      return;
    }

    if (lower === 'regenerate') {
      // Regenerate the first draft (for single occurrence flow)
      const firstDraftId = pending.draftIds[0];
      const firstOccurrenceId = pending.occurrenceIds[0];
      const firstEventId = pending.eventIds[0];
      const firstContactId = pending.contactIds[0];

      if (
        firstDraftId !== undefined &&
        firstOccurrenceId !== undefined &&
        firstEventId !== undefined &&
        firstContactId !== undefined
      ) {
        const event = this.storage.getEventById(firstEventId);
        const contact = this.storage.getContactById(firstContactId);
        if (event !== null && contact !== null) {
          const newDraft = this.draftService.regenerateDraft(
            firstOccurrenceId,
            event,
            contact,
            this.prefs,
          );
          pending.draftIds[0] = newDraft.id;
          await this.whatsapp.sendText(
            jid,
            `${s.reminder.draft(newDraft.body)}\n${s.reminder.prompt}`,
          );
        }
      }
      return;
    }

    // edit <new text> or just "edit" (then await body)
    if (lower.startsWith('edit')) {
      const rest = text.slice(4).trim();
      const firstDraftId = pending.draftIds[0];
      if (firstDraftId === undefined) return;

      if (rest.length > 0) {
        // Inline edit
        const draft = this.draftService.editDraft(firstDraftId, rest);
        this.pendingApprovals.delete(jid);
        await this.whatsapp.sendText(
          jid,
          `Draft updated. Reply \`send\` to deliver or \`skip\` to cancel.\n${s.reminder.draft(draft.edited_body ?? draft.body)}`,
        );
        this.pendingApprovals.set(jid, {
          ...pending,
          phase: 'awaiting_draft_action',
        });
      } else {
        // Await body in next message
        await this.whatsapp.sendText(jid, 'Please send the new message text.');
        this.pendingApprovals.set(jid, {
          ...pending,
          phase: 'awaiting_edit_body',
          pendingEditDraftId: firstDraftId,
        });
      }
      return;
    }

    await this.whatsapp.sendText(jid, s.reminder.prompt);
  }

  // ---------------------------------------------------------------------------
  // Command handlers
  // ---------------------------------------------------------------------------

  private async handleAdd(jid: string, rest: string): Promise<void> {
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    // Parse: <name> <phone> <category> <date>
    // Name can have spaces — we match greedily from the right for the last 3 tokens
    const parts = rest.split(/\s+/);
    if (parts.length < 4) {
      await this.whatsapp.sendText(
        jid,
        'Usage: `add <name> <phone> <category> <date>`\nCategories: birthday, wedding_anniversary, child_birthday, other',
      );
      return;
    }

    const date = parts[parts.length - 1] as string;
    const category = parts[parts.length - 2] as string;
    const phone = parts[parts.length - 3] as string;
    const name = parts.slice(0, parts.length - 3).join(' ');

    // Normalize category aliases
    const normalizedCategory = this.normalizeCategory(category);
    if (normalizedCategory === null) {
      await this.whatsapp.sendText(
        jid,
        `Unknown category "${category}". Use: birthday, wedding_anniversary (or anniversary), child_birthday, other.`,
      );
      return;
    }

    // Validate phone
    const normalizedPhone = phone.replace(/[\s-]/g, '');
    const { validatePhone } = await import('../models/contact.js');
    const validPhone = validatePhone(normalizedPhone);
    if (validPhone === null) {
      await this.whatsapp.sendText(jid, s.contact.invalidPhone);
      return;
    }

    // Check for duplicate
    const existingContact = this.storage.getContactByPhone(validPhone);
    if (existingContact !== null) {
      await this.whatsapp.sendText(
        jid,
        s.contact.duplicatePhone(existingContact.display_name),
      );
      return;
    }

    // Parse date
    let parsedDate: { date: string; yearKnown: boolean };
    try {
      parsedDate = parseOriginDate(date);
    } catch {
      await this.whatsapp.sendText(
        jid,
        `Could not parse date "${date}". Use YYYY-MM-DD or MM-DD.`,
      );
      return;
    }

    // Confirm flow
    await this.whatsapp.sendText(
      jid,
      s.contact.addConfirm(name, validPhone, normalizedCategory, parsedDate.date),
    );

    this.pendingApprovals.set(jid, {
      draftIds: [],
      occurrenceIds: [],
      eventIds: [],
      contactIds: [],
      phase: 'awaiting_add_confirm',
      pendingContactInput: {
        display_name: name,
        phone_e164: validPhone,
        category: normalizedCategory,
        date: parsedDate.date,
        relationship: null,
      },
    });
  }

  private async confirmAdd(jid: string, pending: PendingApproval): Promise<void> {
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    const input = pending.pendingContactInput;
    if (input === undefined) {
      this.pendingApprovals.delete(jid);
      return;
    }

    // Create contact
    const contact = this.contactService.add({
      display_name: input.display_name,
      phone_e164: input.phone_e164,
      relationship: input.relationship,
      tone_override: null,
      language_override: null,
    });

    // Parse origin date
    const parsed = parseOriginDate(input.date);

    // Create event
    const event = this.eventService.addEvent({
      contact_id: contact.id,
      category: input.category,
      origin_date: parsed.date,
      origin_year_known: parsed.yearKnown ? 1 : 0,
      recurrence: 'annual',
      notes: null,
      inferred: 0,
    });

    // Compute next reminder
    const tz = this.prefs.time_zone;
    const next = this.eventService.getNextOccurrence(event, tz);
    const nextFireStr = next.scheduledFireAts[0]?.toLocal().toFormat('yyyy-MM-dd HH:mm') ?? next.occurrenceDate;

    this.pendingApprovals.delete(jid);
    await this.whatsapp.sendText(jid, s.contact.addSuccess(contact.display_name, nextFireStr));
  }

  private async handleList(jid: string): Promise<void> {
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    const contacts = this.contactService.list();
    if (contacts.length === 0) {
      await this.whatsapp.sendText(jid, s.contact.listEmpty);
      return;
    }

    // Group events by month of next occurrence
    const lines: string[] = ['Your contacts and upcoming events:\n'];
    for (const contact of contacts) {
      const events = this.eventService.getEventsForContact(contact.id);
      if (events.length === 0) continue;

      const tz = this.prefs.time_zone;
      const eventLines = events.map((e) => {
        const next = this.eventService.getNextOccurrence(e, tz);
        return `  • ${e.category.replace('_', ' ')} — next: ${next.occurrenceDate}`;
      });
      lines.push(`**${contact.display_name}** (${contact.phone_e164})`);
      lines.push(...eventLines);
    }

    await this.whatsapp.sendText(jid, lines.join('\n'));
  }

  private async handleShow(jid: string, name: string): Promise<void> {
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    const matches = this.contactService.findByName(name);
    if (matches.length === 0) {
      await this.whatsapp.sendText(jid, s.contact.notFound(name));
      return;
    }

    if (matches.length > 1) {
      await this.whatsapp.sendText(
        jid,
        s.contact.ambiguous(matches.map((c) => `${c.display_name} (${c.phone_e164})`)),
      );
      return;
    }

    const contact = matches[0] as (typeof matches)[0];
    const events = this.eventService.getEventsForContact(contact.id);

    if (events.length === 0) {
      await this.whatsapp.sendText(jid, `**${contact.display_name}** has no events stored.`);
      return;
    }

    const tz = this.prefs.time_zone;
    const lines = [`**${contact.display_name}** (${contact.phone_e164}):`];
    for (const e of events) {
      const next = this.eventService.getNextOccurrence(e, tz);
      lines.push(`  • ${e.category.replace('_', ' ')} since ${e.origin_date} — next: ${next.occurrenceDate}`);
    }

    await this.whatsapp.sendText(jid, lines.join('\n'));
  }

  private async handleDeleteContact(jid: string, name: string): Promise<void> {
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    const matches = this.contactService.findByName(name);
    if (matches.length === 0) {
      await this.whatsapp.sendText(jid, s.contact.notFound(name));
      return;
    }

    if (matches.length > 1) {
      await this.whatsapp.sendText(
        jid,
        s.contact.ambiguous(matches.map((c) => `${c.display_name} (${c.phone_e164})`)),
      );
      return;
    }

    const contact = matches[0] as (typeof matches)[0];
    await this.whatsapp.sendText(jid, s.contact.deleteConfirm(contact.display_name));

    this.pendingApprovals.set(jid, {
      draftIds: [],
      occurrenceIds: [],
      eventIds: [],
      contactIds: [contact.id],
      phase: 'awaiting_delete_confirm',
      pendingDeleteContactId: contact.id,
    });
  }

  private async handleStatus(jid: string): Promise<void> {
    const waStatus = this.whatsapp.getStatus();
    const prefs = this.storage.getPreferences();
    const contactCount = this.storage.listContacts().length;
    const allEvents = this.storage.listAllEvents();

    const lines = [
      `WhatsApp: ${waStatus}`,
      `Contacts: ${contactCount}`,
      `Events: ${allEvents.length}`,
      `Language: ${prefs?.primary_language ?? 'not set'}`,
      `Timezone: ${prefs?.time_zone ?? 'not set'}`,
    ];

    await this.whatsapp.sendText(jid, lines.join('\n'));
  }

  private async handlePrefs(jid: string): Promise<void> {
    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);
    const prefs = this.storage.getPreferences();
    if (prefs === null) {
      await this.whatsapp.sendText(jid, 'No preferences set yet.');
      return;
    }

    await this.whatsapp.sendText(
      jid,
      s.prefs.show({
        language: prefs.primary_language,
        tone: prefs.default_tone,
        lead_time: String(prefs.lead_time_days),
        same_day: String(prefs.same_day_reminder),
        belated_grace: String(prefs.belated_grace_days),
        inference: String(prefs.inference_enabled),
        timezone: prefs.time_zone,
      }),
    );
  }

  /**
   * Surface missed occurrences to the user via a belated-greeting message (FR-017).
   * Called by SchedulerService.catchUp() when missed occurrences are within the
   * belated_grace_days window.
   */
  async handleBelatedException(occurrences: EventOccurrence[]): Promise<void> {
    if (this.userJid === null) return;
    if (occurrences.length === 0) return;

    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    for (const occ of occurrences) {
      const event = this.storage.getEventById(occ.event_id);
      if (event === null) continue;

      const contact = this.storage.getContactById(event.contact_id);
      if (contact === null) continue;

      const draft = this.draftService.generateDraft(occ, event, contact, this.prefs);

      const msg = [
        s.reminder.belatedException(contact.display_name, event.category, occ.occurrence_date),
        s.reminder.draft(draft.body),
        s.reminder.prompt,
      ].join('\n');

      await this.whatsapp.sendText(this.userJid, msg);

      this.pendingApprovals.set(this.userJid, {
        draftIds: [draft.id],
        occurrenceIds: [occ.id],
        eventIds: [event.id],
        contactIds: [contact.id],
        phase: 'awaiting_draft_action',
      });
    }
  }

  /**
   * Notify the user that dispatch permanently failed after retries (FR-024).
   */
  async notifyDispatchFailed(draftId: number): Promise<void> {
    if (this.userJid === null) return;

    const lang: Language = this.prefs.primary_language;
    const s = getStrings(lang);

    const draft = this.storage.getDraftById(draftId);
    if (draft === null) return;

    const occurrence = this.storage.getOccurrenceById(draft.occurrence_id);
    if (occurrence === null) return;

    const event = this.storage.getEventById(occurrence.event_id);
    if (event === null) return;

    const contact = this.storage.getContactById(event.contact_id);
    if (contact === null) return;

    const msg = [
      s.reminder.retryFailed,
      s.reminder.undeliverable(contact.display_name, contact.phone_e164),
      s.reminder.prompt,
    ].join('\n');

    await this.whatsapp.sendText(this.userJid, msg);

    this.pendingApprovals.set(this.userJid, {
      draftIds: [draftId],
      occurrenceIds: [occurrence.id],
      eventIds: [event.id],
      contactIds: [contact.id],
      phase: 'awaiting_draft_action',
    });
  }

  private normalizeCategory(input: string): EventCategory | null {
    const map: Record<string, EventCategory> = {
      birthday: 'birthday',
      anniversary: 'wedding_anniversary',
      wedding_anniversary: 'wedding_anniversary',
      child_birthday: 'child_birthday',
      other: 'other',
    };
    return map[input.toLowerCase()] ?? null;
  }
}
