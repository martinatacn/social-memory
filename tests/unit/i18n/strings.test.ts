import { describe, it, expect } from 'vitest';
import { getStrings } from '../../../src/i18n/index.js';

describe('getStrings - EN', () => {
  const s = getStrings('en');

  it('contact.addConfirm formats correctly', () => {
    const result = s.contact.addConfirm('Alice', '+41791112233', 'birthday', '1990-06-14');
    expect(result).toContain('Alice');
    expect(result).toContain('+41791112233');
    expect(result).toContain('birthday');
  });

  it('contact.addSuccess formats correctly', () => {
    const result = s.contact.addSuccess('Alice', '2026-06-14');
    // addSuccess only includes nextReminder, not the name
    expect(result).toContain('2026-06-14');
  });

  it('contact.duplicatePhone formats correctly', () => {
    const result = s.contact.duplicatePhone('Bob');
    expect(result).toContain('Bob');
  });

  it('contact.notFound formats correctly', () => {
    const result = s.contact.notFound('Charlie');
    expect(result).toContain('Charlie');
  });

  it('contact.ambiguous formats correctly', () => {
    const result = s.contact.ambiguous(['Alice', 'Alice Smith']);
    expect(result).toContain('Alice');
    expect(result).toContain('Alice Smith');
  });

  it('contact.deleteConfirm formats correctly', () => {
    const result = s.contact.deleteConfirm('Dave');
    expect(result).toContain('Dave');
  });

  it('contact.deleteSuccess formats correctly', () => {
    const result = s.contact.deleteSuccess('Eve');
    expect(result).toContain('Eve');
  });

  it('reminder.header formats correctly', () => {
    const result = s.reminder.header('Alice', 'birthday', '2026-06-14');
    expect(result).toContain('Alice');
    expect(result).toContain('2026-06-14');
  });

  it('reminder.multiHeader formats correctly', () => {
    const result = s.reminder.multiHeader(3, '2026-06-14');
    expect(result).toContain('3');
    expect(result).toContain('2026-06-14');
  });

  it('reminder.draft formats correctly', () => {
    const result = s.reminder.draft('Happy Birthday!');
    expect(result).toContain('Happy Birthday!');
  });

  it('reminder.sendSuccess formats correctly', () => {
    const result = s.reminder.sendSuccess('Alice');
    expect(result).toContain('Alice');
  });

  it('reminder.undeliverable formats correctly', () => {
    const result = s.reminder.undeliverable('Alice', '+41791112233');
    expect(result).toContain('Alice');
    expect(result).toContain('+41791112233');
  });

  it('reminder.belatedException formats correctly', () => {
    const result = s.reminder.belatedException('Alice', 'birthday', '2026-06-14');
    expect(result).toContain('Alice');
    expect(result).toContain('birthday');
  });

  it('inference.weddingProposal formats correctly', () => {
    const result = s.inference.weddingProposal('Anna and Ben', '2026-06-01');
    expect(result).toContain('Anna and Ben');
    expect(result).toContain('2026-06-01');
  });

  it('inference.birthProposal formats correctly', () => {
    const result = s.inference.birthProposal('Alice', '2026-05-01');
    expect(result).toContain('Alice');
    expect(result).toContain('2026-05-01');
  });

  it('inference.askPhone formats correctly', () => {
    const result = s.inference.askPhone('Bob');
    expect(result).toContain('Bob');
  });

  it('prefs.show formats correctly', () => {
    const result = s.prefs.show({ language: 'en', tone: 'warm' });
    expect(result).toContain('language');
    expect(result).toContain('en');
  });

  it('prefs.updated formats correctly', () => {
    const result = s.prefs.updated('tone', 'formal');
    expect(result).toContain('tone');
    expect(result).toContain('formal');
  });

  it('prefs.invalidValue formats correctly', () => {
    const result = s.prefs.invalidValue('tone', ['warm', 'formal']);
    expect(result).toContain('tone');
    expect(result).toContain('warm');
  });
});

describe('getStrings - DE', () => {
  const s = getStrings('de');

  it('contact.addConfirm is a function and returns a string', () => {
    const result = s.contact.addConfirm('Hans', '+49123456789', 'birthday', '1985-03-15');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('contact.addSuccess returns a string', () => {
    const result = s.contact.addSuccess('Hans', '2026-03-15');
    expect(typeof result).toBe('string');
  });

  it('contact.duplicatePhone returns a string', () => {
    expect(typeof s.contact.duplicatePhone('Franz')).toBe('string');
  });

  it('contact.notFound returns a string', () => {
    expect(typeof s.contact.notFound('Klaus')).toBe('string');
  });

  it('contact.ambiguous returns a string', () => {
    expect(typeof s.contact.ambiguous(['A', 'B'])).toBe('string');
  });

  it('contact.deleteConfirm returns a string', () => {
    expect(typeof s.contact.deleteConfirm('Maria')).toBe('string');
  });

  it('contact.deleteSuccess returns a string', () => {
    expect(typeof s.contact.deleteSuccess('Maria')).toBe('string');
  });

  it('reminder.header returns a string', () => {
    expect(typeof s.reminder.header('Hans', 'birthday', '2026-03-15')).toBe('string');
  });

  it('reminder.multiHeader returns a string', () => {
    expect(typeof s.reminder.multiHeader(2, '2026-03-15')).toBe('string');
  });

  it('reminder.draft returns a string', () => {
    expect(typeof s.reminder.draft('Alles Gute!')).toBe('string');
  });

  it('reminder.sendSuccess returns a string', () => {
    expect(typeof s.reminder.sendSuccess('Hans')).toBe('string');
  });

  it('reminder.undeliverable returns a string', () => {
    expect(typeof s.reminder.undeliverable('Hans', '+49123456789')).toBe('string');
  });

  it('reminder.belatedException returns a string', () => {
    expect(typeof s.reminder.belatedException('Hans', 'birthday', '2026-03-15')).toBe('string');
  });

  it('inference.weddingProposal returns a string', () => {
    expect(typeof s.inference.weddingProposal('Anna und Ben', '2026-06-01')).toBe('string');
  });

  it('inference.birthProposal returns a string', () => {
    expect(typeof s.inference.birthProposal('Hans', '2026-05-01')).toBe('string');
  });

  it('inference.askPhone returns a string', () => {
    expect(typeof s.inference.askPhone('Klaus')).toBe('string');
  });

  it('prefs.show returns a string', () => {
    expect(typeof s.prefs.show({ key: 'val' })).toBe('string');
  });

  it('prefs.updated returns a string', () => {
    expect(typeof s.prefs.updated('key', 'val')).toBe('string');
  });

  it('prefs.invalidValue returns a string', () => {
    expect(typeof s.prefs.invalidValue('tone', ['warm'])).toBe('string');
  });
});

describe('getStrings - FR', () => {
  const s = getStrings('fr');

  it('contact.addConfirm returns a string', () => {
    expect(typeof s.contact.addConfirm('Marie', '+33123456789', 'birthday', '1990-07-14')).toBe('string');
  });

  it('contact.addSuccess returns a string', () => {
    expect(typeof s.contact.addSuccess('Marie', '2026-07-14')).toBe('string');
  });

  it('contact.duplicatePhone returns a string', () => {
    expect(typeof s.contact.duplicatePhone('Pierre')).toBe('string');
  });

  it('contact.notFound returns a string', () => {
    expect(typeof s.contact.notFound('Luc')).toBe('string');
  });

  it('contact.ambiguous returns a string', () => {
    expect(typeof s.contact.ambiguous(['A', 'B'])).toBe('string');
  });

  it('contact.deleteConfirm returns a string', () => {
    expect(typeof s.contact.deleteConfirm('Jean')).toBe('string');
  });

  it('contact.deleteSuccess returns a string', () => {
    expect(typeof s.contact.deleteSuccess('Jean')).toBe('string');
  });

  it('reminder.header returns a string', () => {
    expect(typeof s.reminder.header('Marie', 'birthday', '2026-07-14')).toBe('string');
  });

  it('reminder.multiHeader returns a string', () => {
    expect(typeof s.reminder.multiHeader(2, '2026-07-14')).toBe('string');
  });

  it('reminder.sendSuccess returns a string', () => {
    expect(typeof s.reminder.sendSuccess('Marie')).toBe('string');
  });

  it('reminder.belatedException returns a string', () => {
    expect(typeof s.reminder.belatedException('Marie', 'birthday', '2026-07-14')).toBe('string');
  });

  it('inference.weddingProposal returns a string', () => {
    expect(typeof s.inference.weddingProposal('Anna et Ben', '2026-06-01')).toBe('string');
  });

  it('inference.birthProposal returns a string', () => {
    expect(typeof s.inference.birthProposal('Marie', '2026-05-01')).toBe('string');
  });

  it('inference.askPhone returns a string', () => {
    expect(typeof s.inference.askPhone('Pierre')).toBe('string');
  });

  it('prefs.show returns a string', () => {
    expect(typeof s.prefs.show({ key: 'val' })).toBe('string');
  });

  it('prefs.updated returns a string', () => {
    expect(typeof s.prefs.updated('key', 'val')).toBe('string');
  });

  it('prefs.invalidValue returns a string', () => {
    expect(typeof s.prefs.invalidValue('tone', ['warm'])).toBe('string');
  });
});

describe('getStrings - IT', () => {
  const s = getStrings('it');

  it('contact.addConfirm returns a string', () => {
    expect(typeof s.contact.addConfirm('Marco', '+39123456789', 'birthday', '1985-05-20')).toBe('string');
  });

  it('contact.addSuccess returns a string', () => {
    expect(typeof s.contact.addSuccess('Marco', '2026-05-20')).toBe('string');
  });

  it('contact.duplicatePhone returns a string', () => {
    expect(typeof s.contact.duplicatePhone('Giulia')).toBe('string');
  });

  it('contact.notFound returns a string', () => {
    expect(typeof s.contact.notFound('Luca')).toBe('string');
  });

  it('contact.ambiguous returns a string', () => {
    expect(typeof s.contact.ambiguous(['A', 'B'])).toBe('string');
  });

  it('contact.deleteConfirm returns a string', () => {
    expect(typeof s.contact.deleteConfirm('Maria')).toBe('string');
  });

  it('contact.deleteSuccess returns a string', () => {
    expect(typeof s.contact.deleteSuccess('Maria')).toBe('string');
  });

  it('reminder.header returns a string', () => {
    expect(typeof s.reminder.header('Marco', 'birthday', '2026-05-20')).toBe('string');
  });

  it('reminder.multiHeader returns a string', () => {
    expect(typeof s.reminder.multiHeader(2, '2026-05-20')).toBe('string');
  });

  it('reminder.sendSuccess returns a string', () => {
    expect(typeof s.reminder.sendSuccess('Marco')).toBe('string');
  });

  it('reminder.belatedException returns a string', () => {
    expect(typeof s.reminder.belatedException('Marco', 'birthday', '2026-05-20')).toBe('string');
  });

  it('inference.weddingProposal returns a string', () => {
    expect(typeof s.inference.weddingProposal('Anna e Marco', '2026-06-01')).toBe('string');
  });

  it('inference.birthProposal returns a string', () => {
    expect(typeof s.inference.birthProposal('Marco', '2026-05-01')).toBe('string');
  });

  it('inference.askPhone returns a string', () => {
    expect(typeof s.inference.askPhone('Luca')).toBe('string');
  });

  it('prefs.show returns a string', () => {
    expect(typeof s.prefs.show({ key: 'val' })).toBe('string');
  });

  it('prefs.updated returns a string', () => {
    expect(typeof s.prefs.updated('key', 'val')).toBe('string');
  });

  it('prefs.invalidValue returns a string', () => {
    expect(typeof s.prefs.invalidValue('tone', ['warm'])).toBe('string');
  });
});

describe('getStrings - ES', () => {
  const s = getStrings('es');

  it('contact.addConfirm returns a string', () => {
    expect(typeof s.contact.addConfirm('Maria', '+34123456789', 'birthday', '1988-08-20')).toBe('string');
  });

  it('contact.addSuccess returns a string', () => {
    expect(typeof s.contact.addSuccess('Maria', '2026-08-20')).toBe('string');
  });

  it('contact.duplicatePhone returns a string', () => {
    expect(typeof s.contact.duplicatePhone('Carlos')).toBe('string');
  });

  it('contact.notFound returns a string', () => {
    expect(typeof s.contact.notFound('Ana')).toBe('string');
  });

  it('contact.ambiguous returns a string', () => {
    expect(typeof s.contact.ambiguous(['A', 'B'])).toBe('string');
  });

  it('contact.deleteConfirm returns a string', () => {
    expect(typeof s.contact.deleteConfirm('Juan')).toBe('string');
  });

  it('contact.deleteSuccess returns a string', () => {
    expect(typeof s.contact.deleteSuccess('Juan')).toBe('string');
  });

  it('reminder.header returns a string', () => {
    expect(typeof s.reminder.header('Maria', 'birthday', '2026-08-20')).toBe('string');
  });

  it('reminder.multiHeader returns a string', () => {
    expect(typeof s.reminder.multiHeader(2, '2026-08-20')).toBe('string');
  });

  it('reminder.sendSuccess returns a string', () => {
    expect(typeof s.reminder.sendSuccess('Maria')).toBe('string');
  });

  it('reminder.belatedException returns a string', () => {
    expect(typeof s.reminder.belatedException('Maria', 'birthday', '2026-08-20')).toBe('string');
  });

  it('inference.weddingProposal returns a string', () => {
    expect(typeof s.inference.weddingProposal('Ana y Carlos', '2026-06-01')).toBe('string');
  });

  it('inference.birthProposal returns a string', () => {
    expect(typeof s.inference.birthProposal('Maria', '2026-05-01')).toBe('string');
  });

  it('inference.askPhone returns a string', () => {
    expect(typeof s.inference.askPhone('Carlos')).toBe('string');
  });

  it('prefs.show returns a string', () => {
    expect(typeof s.prefs.show({ key: 'val' })).toBe('string');
  });

  it('prefs.updated returns a string', () => {
    expect(typeof s.prefs.updated('key', 'val')).toBe('string');
  });

  it('prefs.invalidValue returns a string', () => {
    expect(typeof s.prefs.invalidValue('tone', ['warm'])).toBe('string');
  });
});
