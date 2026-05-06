export interface TriggerPattern {
  readonly regex: RegExp;
  readonly category: 'wedding' | 'birth';
}

export const triggers: TriggerPattern[] = [
  // Wedding triggers
  { regex: /\bHochzeit\b/i, category: 'wedding' },
  { regex: /\bheiraten\b/i, category: 'wedding' },
  { regex: /\bgeheiratet\b/i, category: 'wedding' },
  { regex: /\bheiratet\b/i, category: 'wedding' },
  { regex: /\bTrauung\b/i, category: 'wedding' },
  { regex: /\bStandesamt\b/i, category: 'wedding' },
  { regex: /\bgetraut\b/i, category: 'wedding' },
  { regex: /\bVerm[äa]hlung\b/i, category: 'wedding' },
  { regex: /\bEhe geschlossen\b/i, category: 'wedding' },

  // Birth triggers
  { regex: /\bgeboren\b/i, category: 'birth' },
  { regex: /\bGeburt\b/i, category: 'birth' },
  { regex: /\bBaby\b/i, category: 'birth' },
  { regex: /\bNeugeborenes\b/i, category: 'birth' },
  { regex: /\bzur Welt gebracht\b/i, category: 'birth' },
  { regex: /\bentbunden\b/i, category: 'birth' },
  { regex: /\bNachwuchs\b/i, category: 'birth' },
];
