import type { Language } from '../lib/storage/port.js';
import type { Tone } from '../i18n/types.js';

export type DraftStatus = 'proposed' | 'edited' | 'approved' | 'sent' | 'skipped';

export interface GreetingDraft {
  id: number;
  occurrence_id: number;
  language: Language;
  tone: Tone;
  template_variant_id: string;
  body: string;
  status: DraftStatus;
  edited_body: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Returns true if the draft has been edited (edited_body is not null/undefined).
 */
export function wasEdited(draft: GreetingDraft): boolean {
  return draft.edited_body !== null && draft.edited_body !== undefined;
}
