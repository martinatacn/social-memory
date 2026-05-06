export interface IncomingMessage {
  from: string;
  body: string;
  timestamp: Date;
  messageId: string;
}

export type WhatsAppStatus = 'disconnected' | 'connecting' | 'connected' | 'pairing';

export interface WhatsAppPort {
  pair(): Promise<void>;
  sendText(to: string, body: string): Promise<void>;
  onMessage(handler: (msg: IncomingMessage) => void): void;
  getStatus(): WhatsAppStatus;
  disconnect(): void;
}
