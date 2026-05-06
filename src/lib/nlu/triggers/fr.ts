export interface TriggerPattern {
  readonly regex: RegExp;
  readonly category: 'wedding' | 'birth';
}

export const triggers: TriggerPattern[] = [
  // Wedding triggers
  { regex: /\bmariage\b/i, category: 'wedding' },
  { regex: /\bmari[ée]s?\b/i, category: 'wedding' },
  { regex: /\bse marient\b/i, category: 'wedding' },
  { regex: /\bse sont mari[ée]s\b/i, category: 'wedding' },
  { regex: /\bnoces\b/i, category: 'wedding' },
  { regex: /\bc[ée]r[ée]monie\b/i, category: 'wedding' },
  { regex: /\b[ée]pous[ée]\b/i, category: 'wedding' },
  { regex: /\bunion\b/i, category: 'wedding' },

  // Birth triggers
  { regex: /\bn[ée][e]?\b/i, category: 'birth' },
  { regex: /\bnaissance\b/i, category: 'birth' },
  { regex: /\bb[ée]b[ée]\b/i, category: 'birth' },
  { regex: /\bnouveau-n[ée]\b/i, category: 'birth' },
  { regex: /\baccouche[r]?\b/i, category: 'birth' },
  { regex: /\bdonn[ée] naissance\b/i, category: 'birth' },
  { regex: /\bpetit\b/i, category: 'birth' },
];
