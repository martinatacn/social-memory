export interface TriggerPattern {
  readonly regex: RegExp;
  readonly category: 'wedding' | 'birth';
}

export const triggers: TriggerPattern[] = [
  // Wedding triggers
  { regex: /\bmatrimonio\b/i, category: 'wedding' },
  { regex: /\bsposati\b/i, category: 'wedding' },
  { regex: /\bsi sposano\b/i, category: 'wedding' },
  { regex: /\bsi sono sposati\b/i, category: 'wedding' },
  { regex: /\bnozze\b/i, category: 'wedding' },
  { regex: /\bcerimonia\b/i, category: 'wedding' },
  { regex: /\bconvolato\b/i, category: 'wedding' },

  // Birth triggers
  { regex: /\bnato\b/i, category: 'birth' },
  { regex: /\bnascita\b/i, category: 'birth' },
  { regex: /\bbambino\b/i, category: 'birth' },
  { regex: /\bneonato\b/i, category: 'birth' },
  { regex: /\bha partorito\b/i, category: 'birth' },
  { regex: /\bvenuto al mondo\b/i, category: 'birth' },
];
