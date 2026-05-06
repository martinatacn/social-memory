import type { IncomingMessage, WhatsAppPort, WhatsAppStatus } from './port.js';

export interface SentMessage {
  to: string;
  body: string;
  sentAt: Date;
}

export class FakeWhatsAppPort implements WhatsAppPort {
  private readonly sentMessages: SentMessage[] = [];
  private readonly messageHandlers: Array<(msg: IncomingMessage) => void> = [];
  private status: WhatsAppStatus = 'disconnected';
  private failureCount = 0;

  async pair(): Promise<void> {
    this.status = 'connected';
  }

  async sendText(to: string, body: string): Promise<void> {
    if (this.failureCount > 0) {
      this.failureCount--;
      throw new Error('Simulated sendText failure');
    }
    this.sentMessages.push({ to, body, sentAt: new Date() });
  }

  onMessage(handler: (msg: IncomingMessage) => void): void {
    this.messageHandlers.push(handler);
  }

  getStatus(): WhatsAppStatus {
    return this.status;
  }

  disconnect(): void {
    this.status = 'disconnected';
  }

  getSentMessages(): SentMessage[] {
    return [...this.sentMessages];
  }

  injectIncoming(msg: IncomingMessage): void {
    for (const handler of this.messageHandlers) {
      handler(msg);
    }
  }

  simulateFailure(times: number): void {
    this.failureCount = times;
  }
}
