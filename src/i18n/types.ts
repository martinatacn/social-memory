export type EventCategory = 'birthday' | 'wedding_anniversary' | 'child_birthday' | 'other';
export type Tone = 'warm' | 'neutral' | 'formal' | 'playful';

export interface DraftTemplate {
  readonly variantId: string;
  readonly body: string;
}

export interface Strings {
  // Onboarding
  readonly onboarding: {
    readonly welcome: string;
    readonly chooseLanguage: string;
    readonly invalidLanguage: string;
    readonly choosePassphrase: string;
    readonly emptyPassphrase: string;
    readonly keychainPrompt: string;
    readonly setupComplete: string;
  };
  // Contact commands
  readonly contact: {
    readonly addConfirm: (name: string, phone: string, category: EventCategory, date: string) => string;
    readonly addSuccess: (name: string, nextReminder: string) => string;
    readonly duplicatePhone: (existingName: string) => string;
    readonly invalidPhone: string;
    readonly notFound: (name: string) => string;
    readonly ambiguous: (names: string[]) => string;
    readonly listEmpty: string;
    readonly deleteConfirm: (name: string) => string;
    readonly deleteSuccess: (name: string) => string;
  };
  // Reminder + draft
  readonly reminder: {
    readonly header: (name: string, category: EventCategory, date: string) => string;
    readonly multiHeader: (count: number, date: string) => string;
    readonly draft: (body: string) => string;
    readonly prompt: string;
    readonly sendSuccess: (name: string) => string;
    readonly skipped: string;
    readonly undeliverable: (name: string, phone: string) => string;
    readonly retryFailed: string;
    readonly belatedException: (name: string, category: EventCategory, date: string) => string;
  };
  // Inference
  readonly inference: {
    readonly weddingProposal: (names: string, date: string) => string;
    readonly birthProposal: (name: string, date: string) => string;
    readonly confirmPrompt: string;
    readonly declined: string;
    readonly askPhone: (name: string) => string;
  };
  // Preferences
  readonly prefs: {
    readonly show: (prefs: Record<string, string>) => string;
    readonly updated: (key: string, value: string) => string;
    readonly invalidKey: string;
    readonly invalidValue: (key: string, allowed: string[]) => string;
  };
  // Draft templates per category × tone
  readonly drafts: Record<EventCategory, Record<Tone, DraftTemplate[]>>;
  // Misc
  readonly help: string;
  readonly unknownCommand: string;
  readonly wipeConfirm: string;
  readonly wipeSuccess: string;
}
