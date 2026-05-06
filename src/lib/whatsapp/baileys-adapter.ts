import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  type WASocket,
  type BaileysEventMap,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import { join } from 'node:path';
import type { IncomingMessage, WhatsAppPort, WhatsAppStatus } from './port.js';

type MessagesUpsertPayload = BaileysEventMap['messages.upsert'];

export class BaileysAdapter implements WhatsAppPort {
  private sock: WASocket | null = null;
  private status: WhatsAppStatus = 'disconnected';
  private readonly messageHandlers: Array<(msg: IncomingMessage) => void> = [];
  private userJid: string | null = null;
  private readonly sessionDir: string;

  constructor(dataDir: string) {
    this.sessionDir = join(dataDir, 'whatsapp-session');
  }

  async pair(): Promise<void> {
    this.status = 'pairing';

    const { state, saveCreds } = await useMultiFileAuthState(this.sessionDir);

    this.sock = makeWASocket({ auth: state, printQRInTerminal: true });

    this.sock.ev.on('creds.update', saveCreds);

    await new Promise<void>((resolve, reject) => {
      if (this.sock === null) {
        reject(new Error('Socket not initialised'));
        return;
      }

      this.sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr !== undefined) {
          this.status = 'pairing';
        }

        if (connection === 'open') {
          this.status = 'connected';
          this.userJid = this.sock?.user?.id ?? null;
          this.attachMessageListener();
          resolve();
          return;
        }

        if (connection === 'close') {
          const statusCode =
            lastDisconnect?.error instanceof Boom
              ? lastDisconnect.error.output.statusCode
              : undefined;

          const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

          if (shouldReconnect) {
            this.status = 'connecting';
          } else {
            this.status = 'disconnected';
            reject(lastDisconnect?.error ?? new Error('Connection closed'));
          }
        }
      });
    });
  }

  async sendText(to: string, body: string): Promise<void> {
    if (this.sock === null) {
      throw new Error('WhatsApp not connected');
    }
    await this.sock.sendMessage(to, { text: body });
  }

  onMessage(handler: (msg: IncomingMessage) => void): void {
    this.messageHandlers.push(handler);
  }

  getStatus(): WhatsAppStatus {
    return this.status;
  }

  disconnect(): void {
    if (this.sock !== null) {
      this.sock.end(undefined);
      this.sock = null;
    }
    this.status = 'disconnected';
  }

  private attachMessageListener(): void {
    if (this.sock === null) return;

    this.sock.ev.on('messages.upsert', (payload: MessagesUpsertPayload) => {
      for (const message of payload.messages) {
        if (!message.key.fromMe) continue;
        if (message.key.remoteJid !== this.userJid) continue;

        const body =
          message.message?.conversation ??
          message.message?.extendedTextMessage?.text ??
          null;

        if (body === null || body === '') continue;

        const incoming: IncomingMessage = {
          from: message.key.remoteJid ?? '',
          body,
          timestamp: new Date((message.messageTimestamp as number) * 1000),
          messageId: message.key.id ?? '',
        };

        for (const handler of this.messageHandlers) {
          handler(incoming);
        }
      }
    });
  }
}
