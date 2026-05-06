import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deriveKey, generateSalt, keyToHex } from '../../src/lib/crypto/kdf.js';
import { SqlCipherStorageAdapter } from '../../src/lib/storage/sqlite-adapter.js';

let tempDir: string | undefined;

afterEach(() => {
  if (tempDir !== undefined) {
    try {
      rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
    tempDir = undefined;
  }
});

describe('SQLCipher encryption', () => {
  it('opening with the correct key succeeds and data persists', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'birthday-test-'));
    const dbPath = join(tempDir, 'test.db');

    const passphrase = 'my-secret-passphrase';
    const salt = generateSalt();
    const key = await deriveKey(passphrase, salt);
    const hexKey = keyToHex(key);

    // Create the DB and write some data
    const adapter = new SqlCipherStorageAdapter(dbPath, hexKey);
    adapter.createContact({
      phone_e164: '+41791234567',
      display_name: 'Test User',
      relationship: null,
      tone_override: null,
      language_override: null,
    });

    const contacts = adapter.listContacts();
    expect(contacts).toHaveLength(1);
    expect(contacts[0]?.display_name).toBe('Test User');
    adapter.close();

    // Re-open with the same key — data should still be there
    const adapter2 = new SqlCipherStorageAdapter(dbPath, hexKey);
    const contacts2 = adapter2.listContacts();
    expect(contacts2).toHaveLength(1);
    expect(contacts2[0]?.display_name).toBe('Test User');
    adapter2.close();
  });

  it('opening with the wrong hex key throws', async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'birthday-test-'));
    const dbPath = join(tempDir, 'test-wrong.db');

    const salt = generateSalt();
    const key = await deriveKey('correct-passphrase', salt);
    const correctHex = keyToHex(key);
    const wrongHex = 'a'.repeat(64); // 32 bytes of 0xaa

    // Create the DB with the correct key
    const adapter = new SqlCipherStorageAdapter(dbPath, correctHex);
    adapter.createContact({
      phone_e164: '+41791234568',
      display_name: 'Secret User',
      relationship: null,
      tone_override: null,
      language_override: null,
    });
    adapter.close();

    // Try to open with wrong key — should throw
    expect(() => {
      const bad = new SqlCipherStorageAdapter(dbPath, wrongHex);
      // If it doesn't throw on construction, reading should fail
      bad.listContacts();
      bad.close();
    }).toThrow();
  });
});
