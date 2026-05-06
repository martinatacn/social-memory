/**
 * birthday-assistant draft:preview --contact <name> --category <category> --lang <lang>
 *
 * Renders a sample greeting draft for the given contact name, category, and language
 * without touching any stored data.
 */

import { DateTime } from 'luxon';
import type { StoragePort } from '../lib/storage/port.js';
import type { Language } from '../lib/storage/port.js';
import type { EventCategory } from '../i18n/types.js';
import { getStrings } from '../i18n/index.js';

const VALID_LANGS: ReadonlyArray<Language> = ['en', 'de', 'fr', 'it', 'es'];
const VALID_CATEGORIES: ReadonlyArray<EventCategory> = [
  'birthday',
  'wedding_anniversary',
  'child_birthday',
  'other',
];

export async function runDraftPreview(
  args: { contact: string; category: string; lang: string },
  storage: StoragePort,
): Promise<void> {
  // Validate language
  const lang = args.lang as Language;
  if (!VALID_LANGS.includes(lang)) {
    process.stderr.write(
      `Invalid language "${args.lang}". Allowed: ${VALID_LANGS.join(', ')}\n`,
    );
    process.exitCode = 1;
    return;
  }

  // Validate category
  const category = args.category as EventCategory;
  if (!VALID_CATEGORIES.includes(category)) {
    process.stderr.write(
      `Invalid category "${args.category}". Allowed: ${VALID_CATEGORIES.join(', ')}\n`,
    );
    process.exitCode = 1;
    return;
  }

  // Get contact name from storage (or use the name directly for preview)
  const prefs = storage.getPreferences();
  const tone = prefs?.default_tone ?? 'warm';

  const strings = getStrings(lang);
  const templates = strings.drafts[category][tone];

  if (templates.length === 0) {
    process.stderr.write(`No templates found for ${category} / ${tone} in ${lang}\n`);
    process.exitCode = 1;
    return;
  }

  const today = DateTime.now().toISODate() ?? new Date().toISOString().slice(0, 10);

  process.stdout.write(`Draft preview for "${args.contact}" (${category}, ${lang})\n`);
  process.stdout.write(`Tone: ${tone}\n`);
  process.stdout.write('─'.repeat(50) + '\n\n');

  for (const template of templates) {
    const body = template.body
      .replace(/\{name\}/g, args.contact)
      .replace(/\{year\}/g, '')
      .trim();

    process.stdout.write(`[${template.variantId}]\n${body}\n\n`);
  }

  process.stdout.write('─'.repeat(50) + '\n');
  process.stdout.write(`Preview generated: ${today}\n`);
}
