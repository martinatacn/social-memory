/**
 * birthday-assistant pair
 *
 * QR code pairing flow for production users.
 * Displays a QR code in the terminal using qrcode-terminal (if available)
 * or falls back to printing the raw pairing string.
 *
 * The actual WhatsApp connection is established through the BaileysAdapter.
 */

import { join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';

export async function runPair(dataDir: string): Promise<void> {
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }

  const authDir = join(dataDir, 'auth');
  if (!existsSync(authDir)) {
    mkdirSync(authDir, { recursive: true });
  }

  process.stdout.write('Birthday Assistant — WhatsApp Pairing\n');
  process.stdout.write('======================================\n\n');
  process.stdout.write('Starting WhatsApp Web connection...\n');
  process.stdout.write(`Auth data directory: ${authDir}\n\n`);

  // Dynamically import the Baileys adapter to avoid loading heavy dependencies
  // unless the pair command is explicitly invoked.
  const baileysModule = await import('../lib/whatsapp/baileys-adapter.js') as {
    BaileysAdapter: new (dataDir: string) => {
      pair(): Promise<void>;
      disconnect(): void;
    };
  };
  const adapter = new baileysModule.BaileysAdapter(authDir);

  process.stdout.write('Waiting for QR code from WhatsApp...\n');
  process.stdout.write(
    'The QR code will appear here — scan it with WhatsApp on your phone.\n',
  );
  process.stdout.write(
    'Open WhatsApp → Settings → Linked Devices → Link a Device\n\n',
  );

  try {
    await adapter.pair();
    process.stdout.write('\nPairing successful! WhatsApp session established.\n');
    process.stdout.write(`Session saved to: ${authDir}\n`);
    process.stdout.write('You can now start the assistant with: birthday-assistant start\n');
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`Pairing failed: ${msg}\n`);
    process.exitCode = 1;
  } finally {
    adapter.disconnect();
  }
}
