import { describe, it, expect } from 'vitest';
import { parseOriginDate } from '../../../src/models/event.js';
import type { EventCategory } from '../../../src/models/event.js';
import type { CreateEventInput } from '../../../src/models/event.js';

describe('parseOriginDate', () => {
  it('parses YYYY-MM-DD with yearKnown=true', () => {
    const result = parseOriginDate('1990-06-14');
    expect(result.date).toBe('1990-06-14');
    expect(result.yearKnown).toBe(true);
  });

  it('parses another YYYY-MM-DD date', () => {
    const result = parseOriginDate('2000-12-31');
    expect(result.date).toBe('2000-12-31');
    expect(result.yearKnown).toBe(true);
  });

  it('parses MM-DD with yearKnown=false and sets year to 2000', () => {
    const result = parseOriginDate('06-14');
    expect(result.date).toBe('2000-06-14');
    expect(result.yearKnown).toBe(false);
  });

  it('parses 01-01 MM-DD', () => {
    const result = parseOriginDate('01-01');
    expect(result.date).toBe('2000-01-01');
    expect(result.yearKnown).toBe(false);
  });

  it('throws on invalid format (plain text)', () => {
    expect(() => parseOriginDate('not-a-date')).toThrow('Unrecognised date format');
  });

  it('throws on partial year-month without day', () => {
    expect(() => parseOriginDate('1990-06')).toThrow('Unrecognised date format');
  });

  it('throws on empty string', () => {
    expect(() => parseOriginDate('')).toThrow('Unrecognised date format');
  });

  it('throws on YYYY-DD-MM with wrong separator count', () => {
    expect(() => parseOriginDate('1990/06/14')).toThrow('Unrecognised date format');
  });
});

describe('EventCategory type', () => {
  it('allows all valid category values', () => {
    const categories: EventCategory[] = ['birthday', 'wedding_anniversary', 'child_birthday', 'other'];
    expect(categories).toHaveLength(4);
    expect(categories).toContain('birthday');
    expect(categories).toContain('wedding_anniversary');
    expect(categories).toContain('child_birthday');
    expect(categories).toContain('other');
  });
});

describe('CreateEventInput shape', () => {
  it('can construct a valid CreateEventInput object', () => {
    const input: CreateEventInput = {
      contact_id: 1,
      category: 'birthday',
      origin_date: '1990-06-14',
      origin_year_known: 1,
      recurrence: 'annual',
      notes: null,
      inferred: 0,
    };
    expect(input.category).toBe('birthday');
    expect(input.origin_year_known).toBe(1);
    expect(input.recurrence).toBe('annual');
  });
});
