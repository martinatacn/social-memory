import { randomBytes } from 'node:crypto';
import * as argon2 from 'argon2';

const KDF_OPTIONS = {
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
  hashLength: 32,
  type: argon2.argon2id,
} as const;

export async function deriveKey(passphrase: string, salt: Buffer): Promise<Buffer> {
  const raw = await argon2.hash(passphrase, {
    ...KDF_OPTIONS,
    salt,
    raw: true,
  });
  return raw;
}

export function generateSalt(): Buffer {
  return randomBytes(16);
}

export function keyToHex(key: Buffer): string {
  return key.toString('hex');
}
