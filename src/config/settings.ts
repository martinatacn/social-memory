import type { StoragePort } from '../lib/storage/port.js';
import type { Preferences } from '../models/preferences.js';
import { DEFAULT_PREFERENCES } from '../models/preferences.js';

export function loadPreferences(storage: StoragePort): Preferences {
  const existing = storage.getPreferences();
  if (existing !== null) return existing;
  return storage.upsertPreferences(DEFAULT_PREFERENCES);
}

export function savePreferences(storage: StoragePort, prefs: Preferences): void {
  storage.upsertPreferences(prefs);
}
