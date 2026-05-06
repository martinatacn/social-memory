import { describe, it, expect } from 'vitest';
import { DEFAULT_PREFERENCES } from '../../../src/models/preferences.js';

describe('DEFAULT_PREFERENCES', () => {
  it('has primary_language set to "en"', () => {
    expect(DEFAULT_PREFERENCES.primary_language).toBe('en');
  });

  it('has default_tone set to "warm"', () => {
    expect(DEFAULT_PREFERENCES.default_tone).toBe('warm');
  });

  it('has lead_time_days set to 1', () => {
    expect(DEFAULT_PREFERENCES.lead_time_days).toBe(1);
  });

  it('has same_day_reminder set to 1', () => {
    expect(DEFAULT_PREFERENCES.same_day_reminder).toBe(1);
  });

  it('has time_zone as a non-empty string', () => {
    expect(typeof DEFAULT_PREFERENCES.time_zone).toBe('string');
    expect(DEFAULT_PREFERENCES.time_zone.length).toBeGreaterThan(0);
  });

  it('has belated_grace_days set to 7', () => {
    expect(DEFAULT_PREFERENCES.belated_grace_days).toBe(7);
  });

  it('has inference_enabled set to 1', () => {
    expect(DEFAULT_PREFERENCES.inference_enabled).toBe(1);
  });

  it('has keychain_caching_enabled set to 1', () => {
    expect(DEFAULT_PREFERENCES.keychain_caching_enabled).toBe(1);
  });
});
