export interface TriggerPattern {
  readonly regex: RegExp;
  readonly category: 'wedding' | 'birth';
}

export const triggers: TriggerPattern[] = [
  // Wedding triggers
  { regex: /\bwedding\b/i, category: 'wedding' },
  { regex: /\bmarried\b/i, category: 'wedding' },
  { regex: /\bgetting married\b/i, category: 'wedding' },
  { regex: /\btied the knot\b/i, category: 'wedding' },
  { regex: /\bsave the date\b/i, category: 'wedding' },
  { regex: /\bnuptials\b/i, category: 'wedding' },
  { regex: /\bceremony\b/i, category: 'wedding' },
  { regex: /\bwed /i, category: 'wedding' },
  { regex: /\bwed,/i, category: 'wedding' },

  // Birth triggers
  { regex: /\bborn\b/i, category: 'birth' },
  { regex: /\bbaby\b/i, category: 'birth' },
  { regex: /\bnewborn\b/i, category: 'birth' },
  { regex: /\bhad a baby\b/i, category: 'birth' },
  { regex: /\bgave birth\b/i, category: 'birth' },
  { regex: /\bbirth of\b/i, category: 'birth' },
  { regex: /\bdelivered\b/i, category: 'birth' },
];
