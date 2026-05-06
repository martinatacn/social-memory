export interface TriggerPattern {
  readonly regex: RegExp;
  readonly category: 'wedding' | 'birth';
}

export const triggers: TriggerPattern[] = [
  // Wedding triggers
  { regex: /\bboda\b/i, category: 'wedding' },
  { regex: /\bcasaron\b/i, category: 'wedding' },
  { regex: /\bse casan\b/i, category: 'wedding' },
  { regex: /\bse casaron\b/i, category: 'wedding' },
  { regex: /\bmatrimonio\b/i, category: 'wedding' },
  { regex: /\bceremonia\b/i, category: 'wedding' },
  { regex: /\bnupcial\b/i, category: 'wedding' },
  { regex: /\benlace\b/i, category: 'wedding' },

  // Birth triggers
  { regex: /\bnacido\b/i, category: 'birth' },
  { regex: /\bnaci[oó]\b/i, category: 'birth' },
  { regex: /\bnacimiento\b/i, category: 'birth' },
  { regex: /\bbeb[eé]\b/i, category: 'birth' },
  { regex: /\breci[eé]n nacido\b/i, category: 'birth' },
  { regex: /\bdio a luz\b/i, category: 'birth' },
];
