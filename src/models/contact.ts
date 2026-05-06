import type { Tone } from '../i18n/types.js';
import type { Language } from '../lib/storage/port.js';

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

export type CreateContactInput = Omit<Contact, 'id' | 'created_at' | 'updated_at'>;

const E164_REGEX = /^\+[1-9]\d{1,14}$/;

/**
 * Validates a phone string against E.164.
 * Returns the phone as-is if valid, null otherwise.
 */
export function validatePhone(phone: string): string | null {
  if (E164_REGEX.test(phone)) {
    return phone;
  }
  return null;
}

/**
 * Strips spaces and hyphens from a phone string, then validates against E.164.
 * Returns normalized phone on success, throws if invalid.
 */
export function normalizePhone(phone: string): string {
  const stripped = phone.replace(/[\s-]/g, '');
  const result = validatePhone(stripped);
  if (result === null) {
    throw new Error(`Invalid phone number: ${phone}`);
  }
  return result;
}
