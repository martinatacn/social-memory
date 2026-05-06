import { createInterface } from 'node:readline';
import { mkdirSync } from 'node:fs';
import { getPaths } from './config/paths.js';
import { loadPreferences } from './config/settings.js';
import { deriveKey, generateSalt, keyToHex } from './lib/crypto/kdf.js';
import { loadKey, saveKey } from './lib/crypto/keychain.js';
import { SqlCipherStorageAdapter } from './lib/storage/sqlite-adapter.js';
import { BaileysAdapter } from './lib/whatsapp/baileys-adapter.js';
import { createLogger } from './lib/logging.js';

const logger = createLogger('daemon');

async function promptPassphrase(): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question('Enter passphrase: ', (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

export async function main(): Promise<void> {
  const paths = getPaths();
  mkdirSync(paths.dataDir, { recursive: true });
  mkdirSync(paths.configDir, { recursive: true });

  // Bootstrap with a temporary unencrypted DB to read preferences
  // (keychain_caching_enabled controls whether we prompt each start)
  // For the first run, derive the key unconditionally.
  const cachedKey = await loadKey();
  let hexKey: string;

  if (cachedKey !== null) {
    hexKey = cachedKey;
  } else {
    const passphrase = await promptPassphrase();
    const salt = generateSalt();
    const key = await deriveKey(passphrase, salt);
    hexKey = keyToHex(key);
  }

  const storage = new SqlCipherStorageAdapter(paths.dbPath, hexKey);
  const prefs = loadPreferences(storage);

  if (prefs.keychain_caching_enabled === 1 && cachedKey === null) {
    await saveKey(hexKey);
  }

  logger.info({ timezone: prefs.time_zone }, 'Preferences loaded');

  const whatsapp = new BaileysAdapter(paths.dataDir);
  whatsapp.onMessage((msg) => {
    logger.info({ messageId: msg.messageId }, 'Incoming self-chat message');
  });

  logger.info('Pairing with WhatsApp…');
  await whatsapp.pair();
  logger.info('WhatsApp connected');

  logger.info('scheduler started');

  process.on('SIGINT', () => {
    logger.info('Shutting down');
    whatsapp.disconnect();
    storage.close();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    logger.info('Shutting down');
    whatsapp.disconnect();
    storage.close();
    process.exit(0);
  });

  // Keep the process alive
  await new Promise<void>(() => {
    // Intentionally unresolved — process runs until signal
  });
}

// Top-level invocation when run directly
main().catch((err: unknown) => {
  logger.error({ err }, 'Fatal error');
  process.exit(1);
});
