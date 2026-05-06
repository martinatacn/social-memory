import { describe, it, expect } from 'vitest';
import { InMemoryStorageAdapter } from '../../../src/lib/storage/in-memory-adapter.js';
import { loadPreferences, savePreferences } from '../../../src/config/settings.js';

describe('loadPreferences', () => {
  it('creates default preferences when none exist', () => {
    const storage = new InMemoryStorageAdapter();
    const prefs = loadPreferences(storage);
    expect(prefs.primary_language).toBe('en');
    expect(prefs.default_tone).toBe('warm');
    expect(prefs.lead_time_days).toBe(1);
    expect(prefs.id).toBe(1);
  });

  it('returns existing preferences when already set', () => {
    const storage = new InMemoryStorageAdapter();
    storage.upsertPreferences({ primary_language: 'de', default_tone: 'formal' });
    const prefs = loadPreferences(storage);
    expect(prefs.primary_language).toBe('de');
    expect(prefs.default_tone).toBe('formal');
  });

  it('returns updated_at as a valid ISO string', () => {
    const storage = new InMemoryStorageAdapter();
    const prefs = loadPreferences(storage);
    expect(typeof prefs.updated_at).toBe('string');
    expect(prefs.updated_at.length).toBeGreaterThan(0);
  });
});

describe('savePreferences', () => {
  it('persists preferences to storage', () => {
    const storage = new InMemoryStorageAdapter();
    const prefs = loadPreferences(storage);
    savePreferences(storage, { ...prefs, lead_time_days: 3 });
    const loaded = loadPreferences(storage);
    expect(loaded.lead_time_days).toBe(3);
  });

  it('does not throw when called multiple times', () => {
    const storage = new InMemoryStorageAdapter();
    const prefs = loadPreferences(storage);
    expect(() => {
      savePreferences(storage, prefs);
      savePreferences(storage, { ...prefs, belated_grace_days: 14 });
    }).not.toThrow();
  });
});
