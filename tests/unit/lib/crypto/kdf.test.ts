import { describe, it, expect } from 'vitest';
import { deriveKey, generateSalt, keyToHex } from '../../../../src/lib/crypto/kdf.js';

describe('kdf', () => {
  it('deriveKey produces a 32-byte Buffer', async () => {
    const salt = generateSalt();
    const key = await deriveKey('test-passphrase', salt);
    expect(Buffer.isBuffer(key)).toBe(true);
    expect(key.length).toBe(32);
  });

  it('same passphrase and salt always produces the same key', async () => {
    const salt = generateSalt();
    const key1 = await deriveKey('my-passphrase', salt);
    const key2 = await deriveKey('my-passphrase', salt);
    expect(key1.toString('hex')).toBe(key2.toString('hex'));
  });

  it('different salts produce different keys', async () => {
    const salt1 = generateSalt();
    const salt2 = generateSalt();
    const key1 = await deriveKey('my-passphrase', salt1);
    const key2 = await deriveKey('my-passphrase', salt2);
    expect(key1.toString('hex')).not.toBe(key2.toString('hex'));
  });

  it('generateSalt returns 16 bytes', () => {
    const salt = generateSalt();
    expect(Buffer.isBuffer(salt)).toBe(true);
    expect(salt.length).toBe(16);
  });

  it('keyToHex returns a 64-character hex string for a 32-byte key', async () => {
    const salt = generateSalt();
    const key = await deriveKey('passphrase', salt);
    const hex = keyToHex(key);
    expect(hex).toMatch(/^[0-9a-f]{64}$/);
  });
});
