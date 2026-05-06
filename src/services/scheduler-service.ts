import { DateTime } from 'luxon';
import type { StoragePort } from '../lib/storage/port.js';
import type { WhatsAppPort } from '../lib/whatsapp/port.js';
import type { Preferences } from '../models/preferences.js';
import type { EventOccurrence } from '../models/event-occurrence.js';
import type { ConversationService } from './conversation-service.js';

export class SchedulerService {
  private readonly storage: StoragePort;
  private readonly whatsapp: WhatsAppPort;
  private readonly conversation: ConversationService;
  private readonly prefs: Preferences;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    storage: StoragePort,
    whatsapp: WhatsAppPort,
    conversation: ConversationService,
    prefs: Preferences,
  ) {
    this.storage = storage;
    this.whatsapp = whatsapp;
    this.conversation = conversation;
    this.prefs = prefs;
  }

  /**
   * Start the scheduler — runs catch-up sweep, then finds the next pending
   * occurrence and sets a timer.
   */
  async start(): Promise<void> {
    await this.catchUp();
    this.scheduleNext();
  }

  /**
   * Stop the scheduler — clears the current timer.
   */
  stop(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  /**
   * Catch-up sweep (FR-023): called on start().
   * - Occurrences pending within the last 24h → fire immediately via tick-style logic.
   * - Occurrences pending older than 24h → mark as 'missed', surface via conversation.
   */
  async catchUp(): Promise<void> {
    const now = DateTime.utc();
    const nowIso = now.toISO() ?? new Date().toISOString();
    const graceCutoff = now.minus({ hours: 24 }).toISO() ?? new Date().toISOString();

    // Mark occurrences older than 24h as missed
    const tooOld = this.storage.listPendingOccurrencesBefore(graceCutoff);
    for (const occ of tooOld) {
      this.storage.updateOccurrence(occ.id, { status: 'missed' });
    }

    // Occurrences scheduled between (now-24h, now] → fire immediately as late
    const lateButValid = this.storage.listPendingOccurrencesBefore(nowIso).filter(
      (o) => o.scheduled_fire_at > graceCutoff,
    );

    if (lateButValid.length > 0) {
      // Group by occurrence_date and fire, same as tick()
      const byDate = new Map<string, typeof lateButValid>();
      for (const occ of lateButValid) {
        const existing = byDate.get(occ.occurrence_date);
        if (existing !== undefined) {
          existing.push(occ);
        } else {
          byDate.set(occ.occurrence_date, [occ]);
        }
      }

      for (const [, occurrences] of byDate) {
        const firedAt = DateTime.utc().toISO() ?? new Date().toISOString();
        for (const occ of occurrences) {
          this.storage.updateOccurrence(occ.id, { status: 'fired', fired_at: firedAt });
        }
        await this.conversation.sendReminder(
          occurrences.map((o) => ({ ...o, status: 'fired' as const, fired_at: firedAt })),
        );
      }
    }

    // Surface missed occurrences via belated greeting flow
    const missed = this.getMissedOccurrences();
    if (missed.length > 0) {
      await this.conversation.handleBelatedException(missed);
    }
  }

  /**
   * Returns occurrences with status='missed' within the belated_grace_days window.
   */
  getMissedOccurrences(): EventOccurrence[] {
    const cutoff = DateTime.utc()
      .minus({ days: this.prefs.belated_grace_days })
      .toISO() ?? new Date().toISOString();

    // We need to query missed occurrences — use a broad "before now" query and filter
    const allPendingOrMissed = this.storage.listMissedOccurrences();
    return allPendingOrMissed.filter((o) => o.scheduled_fire_at >= cutoff);
  }

  /**
   * 90-day retention sweep (FR-021 / T071):
   * Deletes dispatch_attempt and greeting_draft rows where the occurrence is
   * terminal and fired_at < now-90days.
   */
  runRetentionSweep(): void {
    const cutoff = DateTime.utc().minus({ days: 90 }).toISO() ?? new Date().toISOString();
    this.storage.purgeOldAttempts(cutoff);
    this.storage.purgeOldDrafts(cutoff);
  }

  /**
   * The actual fire logic: finds all occurrences due now, groups by occurrence_date,
   * fires each group as one reminder via conversation service, marks as 'fired'.
   */
  async tick(): Promise<void> {
    const nowIso = DateTime.utc().toISO() ?? new Date().toISOString();

    // Also mark stale pending occurrences (>24h) as missed
    this.markMissed();

    const due = this.storage.listPendingOccurrencesBefore(nowIso);

    if (due.length === 0) {
      this.scheduleNext();
      return;
    }

    // Group by occurrence_date (FR-015)
    const byDate = new Map<string, typeof due>();
    for (const occ of due) {
      const existing = byDate.get(occ.occurrence_date);
      if (existing !== undefined) {
        existing.push(occ);
      } else {
        byDate.set(occ.occurrence_date, [occ]);
      }
    }

    // Fire each group
    for (const [, occurrences] of byDate) {
      // Mark all as fired first
      const firedAt = DateTime.utc().toISO() ?? new Date().toISOString();
      for (const occ of occurrences) {
        this.storage.updateOccurrence(occ.id, { status: 'fired', fired_at: firedAt });
      }

      // Send reminder for the group via conversation service
      await this.conversation.sendReminder(
        occurrences.map((o) => ({ ...o, status: 'fired' as const, fired_at: firedAt })),
      );
    }

    this.scheduleNext();
  }

  /**
   * Find the next pending occurrence and set a setTimeout for it.
   */
  scheduleNext(): void {
    this.stop();

    // Get the soonest pending occurrence after now
    const upcoming = this.storage.listPendingOccurrencesBefore(
      // Set far future to get all pending, then pick soonest
      '9999-12-31T23:59:59Z',
    );

    if (upcoming.length === 0) {
      return;
    }

    // Find the soonest fire time
    const sorted = [...upcoming].sort((a, b) =>
      a.scheduled_fire_at.localeCompare(b.scheduled_fire_at),
    );

    const next = sorted[0];
    if (next === undefined) return;

    const fireAt = DateTime.fromISO(next.scheduled_fire_at, { zone: 'utc' });
    const now = DateTime.utc();
    const delayMs = Math.max(0, fireAt.toMillis() - now.toMillis());

    this.timer = setTimeout(() => {
      void this.tick();
    }, delayMs);
  }

  private markMissed(): void {
    const graceCutoff = DateTime.utc()
      .minus({ hours: 24 })
      .toISO() ?? new Date().toISOString();

    const stale = this.storage.listPendingOccurrencesBefore(graceCutoff);
    for (const occ of stale) {
      this.storage.updateOccurrence(occ.id, { status: 'missed' });
    }
  }
}
