import type { Preferences } from '../lib/storage/port.js';
import { getSystemTimezone } from '../lib/time/timezones.js';

export type { Preferences };

export const DEFAULT_PREFERENCES: Omit<Preferences, 'id' | 'updated_at'> = {
  primary_language: 'en',
  default_tone: 'warm',
  lead_time_days: 1,
  same_day_reminder: 1,
  time_zone: getSystemTimezone(),
  belated_grace_days: 7,
  inference_enabled: 1,
  keychain_caching_enabled: 1,
};
