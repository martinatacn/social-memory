import { describe, it, expect } from 'vitest';
import { TERMINAL_STATUSES } from '../../../src/models/event-occurrence.js';
import type { OccurrenceStatus } from '../../../src/models/event-occurrence.js';

describe('TERMINAL_STATUSES', () => {
  it('contains "sent"', () => {
    expect(TERMINAL_STATUSES).toContain('sent');
  });

  it('contains "sent_late"', () => {
    expect(TERMINAL_STATUSES).toContain('sent_late');
  });

  it('contains "skipped"', () => {
    expect(TERMINAL_STATUSES).toContain('skipped');
  });

  it('contains "failed_after_retries"', () => {
    expect(TERMINAL_STATUSES).toContain('failed_after_retries');
  });

  it('contains "missed"', () => {
    expect(TERMINAL_STATUSES).toContain('missed');
  });

  it('has exactly 5 terminal statuses', () => {
    expect(TERMINAL_STATUSES).toHaveLength(5);
  });

  it('does not contain non-terminal statuses', () => {
    expect(TERMINAL_STATUSES).not.toContain('pending');
    expect(TERMINAL_STATUSES).not.toContain('fired');
  });
});

describe('OccurrenceStatus type', () => {
  it('covers all valid status values', () => {
    const allStatuses: OccurrenceStatus[] = [
      'pending',
      'fired',
      'sent',
      'sent_late',
      'skipped',
      'failed_after_retries',
      'missed',
    ];
    expect(allStatuses).toHaveLength(7);
  });

  it('terminal statuses are a subset of all statuses', () => {
    const allStatuses: OccurrenceStatus[] = [
      'pending',
      'fired',
      'sent',
      'sent_late',
      'skipped',
      'failed_after_retries',
      'missed',
    ];
    for (const status of TERMINAL_STATUSES) {
      expect(allStatuses).toContain(status);
    }
  });
});
