import * as crypto from 'crypto';
import * as chrono from 'chrono-node';
import type { Language } from '../i18n/index.js';
import type { TriggerPattern } from '../lib/nlu/triggers/en.js';
import { extractNames } from '../lib/nlu/name-extractor.js';

export interface InferenceProposal {
  category: 'wedding_anniversary' | 'child_birthday';
  date: string;
  candidateNames: string[];
  rawText: string;
  signature: string;
}

type TriggerModule = { triggers: TriggerPattern[] };

const modMap: Record<Language, () => Promise<TriggerModule>> = {
  en: () => import('../lib/nlu/triggers/en.js'),
  de: () => import('../lib/nlu/triggers/de.js'),
  fr: () => import('../lib/nlu/triggers/fr.js'),
  it: () => import('../lib/nlu/triggers/it.js'),
  es: () => import('../lib/nlu/triggers/es.js'),
};

function formatDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildSignature(
  category: 'wedding_anniversary' | 'child_birthday',
  date: string,
  names: string[],
): string {
  const input = category + date + names.join('');
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, 16);
}

export class InferenceService {
  private readonly declinedSignatures: Set<string> = new Set();

  constructor(
    private readonly lang: Language,
    private readonly enabled: boolean,
  ) {}

  async detect(text: string): Promise<InferenceProposal | null> {
    if (!this.enabled) {
      return null;
    }

    const mod = await modMap[this.lang]();
    const { triggers } = mod;

    let matchedCategory: 'wedding' | 'birth' | null = null;
    let matchIndex = -1;

    for (const pattern of triggers) {
      const match = pattern.regex.exec(text);
      if (match !== null) {
        matchedCategory = pattern.category;
        matchIndex = match.index;
        break;
      }
    }

    if (matchedCategory === null || matchIndex === -1) {
      return null;
    }

    // Try parsing a date from the text. For birth events we prefer past dates;
    // for weddings we also accept future dates (invitations).
    const referenceDate = new Date();
    let parsedDate: Date | null = null;

    if (matchedCategory === 'birth') {
      parsedDate = chrono.parseDate(text, referenceDate, { forwardDate: false });
    }

    if (parsedDate === null) {
      // Fall back to general parse (allows future dates — useful for wedding invitations)
      parsedDate = chrono.parseDate(text, referenceDate);
    }

    if (parsedDate === null) {
      return null;
    }

    const dateStr = formatDate(parsedDate);
    const category: 'wedding_anniversary' | 'child_birthday' =
      matchedCategory === 'wedding' ? 'wedding_anniversary' : 'child_birthday';

    const { names: candidateNames } = extractNames(text, matchIndex);
    const signature = buildSignature(category, dateStr, candidateNames);

    return { category, date: dateStr, candidateNames, rawText: text, signature };
  }

  isDeclined(signature: string): boolean {
    return this.declinedSignatures.has(signature);
  }

  markDeclined(signature: string): void {
    this.declinedSignatures.add(signature);
  }
}
