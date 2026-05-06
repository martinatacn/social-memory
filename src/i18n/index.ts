import type { Strings } from './types.js';
import { en } from './en.js';
import { de } from './de.js';
import { fr } from './fr.js';
import { it } from './it.js';
import { es } from './es.js';

export type Language = 'en' | 'de' | 'fr' | 'it' | 'es';
export type { Strings };

const bundles: Record<Language, Strings> = { en, de, fr, it, es };

export function getStrings(lang: Language): Strings {
  return bundles[lang];
}
