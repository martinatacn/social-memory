import { describe, it, expect, beforeEach } from 'vitest';
import { FakeWhatsAppPort } from '../../../../src/lib/whatsapp/fake-adapter.js';

describe('FakeWhatsAppPort', () => {
  let adapter: FakeWhatsAppPort;

  beforeEach(() => {
    adapter = new FakeWhatsAppPort();
  });

  describe('pair()', () => {
    it('sets status to connected', async () => {
      await adapter.pair();
      expect(adapter.getStatus()).toBe('connected');
    });
  });

  describe('sendText()', () => {
    it('sends a text message and stores it', async () => {
      await adapter.sendText('+41791112233', 'Hello!');
      const sent = adapter.getSentMessages();
      expect(sent).toHaveLength(1);
      expect(sent[0]?.to).toBe('+41791112233');
      expect(sent[0]?.body).toBe('Hello!');
    });

    it('stores multiple messages in order', async () => {
      await adapter.sendText('+41791112233', 'First');
      await adapter.sendText('+41791112233', 'Second');
      const sent = adapter.getSentMessages();
      expect(sent).toHaveLength(2);
      expect(sent[0]?.body).toBe('First');
      expect(sent[1]?.body).toBe('Second');
    });

    it('throws when simulateFailure is active', async () => {
      adapter.simulateFailure(1);
      await expect(adapter.sendText('+41791112233', 'Hi')).rejects.toThrow('Simulated sendText failure');
    });

    it('recovers after simulated failures are exhausted', async () => {
      adapter.simulateFailure(1);
      await expect(adapter.sendText('+41791112233', 'fail')).rejects.toThrow();
      await adapter.sendText('+41791112233', 'success');
      expect(adapter.getSentMessages()).toHaveLength(1);
    });
  });

  describe('getStatus()', () => {
    it('returns "disconnected" initially', () => {
      expect(adapter.getStatus()).toBe('disconnected');
    });
  });

  describe('disconnect()', () => {
    it('sets status back to disconnected', async () => {
      await adapter.pair();
      adapter.disconnect();
      expect(adapter.getStatus()).toBe('disconnected');
    });
  });

  describe('getSentMessages()', () => {
    it('returns a copy of the sent messages array', async () => {
      await adapter.sendText('+41791112233', 'test');
      const msgs1 = adapter.getSentMessages();
      const msgs2 = adapter.getSentMessages();
      expect(msgs1).not.toBe(msgs2); // different reference
      expect(msgs1).toEqual(msgs2);  // same content
    });
  });

  describe('onMessage() / injectIncoming()', () => {
    it('calls registered message handler with injected message', () => {
      const received: string[] = [];
      adapter.onMessage((msg) => {
        received.push(msg.body);
      });
      adapter.injectIncoming({ from: '+41791112233', body: 'hello', timestamp: new Date() });
      expect(received).toHaveLength(1);
      expect(received[0]).toBe('hello');
    });

    it('calls multiple registered handlers', () => {
      const calls1: number[] = [];
      const calls2: number[] = [];
      adapter.onMessage(() => calls1.push(1));
      adapter.onMessage(() => calls2.push(2));
      adapter.injectIncoming({ from: '+41791112233', body: 'test', timestamp: new Date() });
      expect(calls1).toHaveLength(1);
      expect(calls2).toHaveLength(1);
    });
  });

  describe('simulateFailure()', () => {
    it('causes multiple failures when count > 1', async () => {
      adapter.simulateFailure(2);
      await expect(adapter.sendText('+1', 'a')).rejects.toThrow();
      await expect(adapter.sendText('+1', 'b')).rejects.toThrow();
      // Third one succeeds
      await adapter.sendText('+1', 'c');
      expect(adapter.getSentMessages()).toHaveLength(1);
    });
  });
});
