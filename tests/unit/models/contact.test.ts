import { describe, it, expect } from 'vitest';
import { validatePhone, normalizePhone } from '../../../src/models/contact.js';

describe('validatePhone', () => {
  it('accepts a valid E.164 number', () => {
    expect(validatePhone('+41791112233')).toBe('+41791112233');
  });

  it('accepts a short but valid E.164 number', () => {
    expect(validatePhone('+12345678')).toBe('+12345678');
  });

  it('accepts a maximum-length E.164 number', () => {
    expect(validatePhone('+123456789012345')).toBe('+123456789012345');
  });

  it('rejects a number missing the leading +', () => {
    expect(validatePhone('41791112233')).toBeNull();
  });

  it('rejects a number that is too short (only +CC)', () => {
    expect(validatePhone('+1')).toBeNull();
  });

  it('rejects a number with letters', () => {
    expect(validatePhone('+417911122AB')).toBeNull();
  });

  it('rejects an empty string', () => {
    expect(validatePhone('')).toBeNull();
  });

  it('rejects a number with spaces', () => {
    expect(validatePhone('+41 79 111 22 33')).toBeNull();
  });

  it('rejects a number starting with +0 (leading zero not allowed)', () => {
    expect(validatePhone('+041791112233')).toBeNull();
  });

  it('rejects a number that is too long (>15 digits)', () => {
    expect(validatePhone('+1234567890123456')).toBeNull();
  });
});

describe('normalizePhone', () => {
  it('strips spaces and returns the normalized E.164 number', () => {
    expect(normalizePhone('+41 79 111 22 33')).toBe('+41791112233');
  });

  it('strips hyphens and returns the normalized E.164 number', () => {
    expect(normalizePhone('+41-79-111-22-33')).toBe('+41791112233');
  });

  it('passes through an already-normalized E.164 number', () => {
    expect(normalizePhone('+41791112233')).toBe('+41791112233');
  });

  it('strips mixed spaces and hyphens', () => {
    expect(normalizePhone('+1-800 555-1234')).toBe('+18005551234');
  });

  it('throws when the stripped number is invalid (no +)', () => {
    expect(() => normalizePhone('0791112233')).toThrow('Invalid phone number');
  });

  it('throws when the stripped number contains letters', () => {
    expect(() => normalizePhone('+417911122AB')).toThrow('Invalid phone number');
  });
});
