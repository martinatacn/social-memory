import { describe, it, expect, beforeEach } from 'vitest';
import { InferenceService } from '../../src/services/inference-service.js';

describe('InferenceService integration', () => {
  describe('English wedding mention', () => {
    it('returns a wedding_anniversary proposal for an English wedding text', async () => {
      const service = new InferenceService('en', true);
      const proposal = await service.detect(
        'Anna and Ben are getting married on June 14, 2026',
      );

      expect(proposal).not.toBeNull();
      expect(proposal?.category).toBe('wedding_anniversary');
      expect(proposal?.date).toBeTruthy();
      expect(proposal?.signature).toHaveLength(16);
    });
  });

  describe('German birth mention', () => {
    it('returns a child_birthday proposal for a German birth text', async () => {
      const service = new InferenceService('de', true);
      const proposal = await service.detect(
        'Emma wurde am 22. September 2025 geboren',
      );

      expect(proposal).not.toBeNull();
      expect(proposal?.category).toBe('child_birthday');
    });
  });

  describe('declined signature guard', () => {
    let service: InferenceService;
    const text = 'Jack and Jill are getting married next June';

    beforeEach(() => {
      service = new InferenceService('en', true);
    });

    it('initially returns a proposal', async () => {
      const proposal = await service.detect(text);
      expect(proposal).not.toBeNull();
    });

    it('after markDeclined, isDeclined returns true for that signature', async () => {
      const proposal = await service.detect(text);
      expect(proposal).not.toBeNull();

      const sig = proposal?.signature;
      if (sig === undefined) throw new Error('Expected signature');

      expect(service.isDeclined(sig)).toBe(false);

      service.markDeclined(sig);

      expect(service.isDeclined(sig)).toBe(true);
    });

    it('a fresh service instance does not carry over declined signatures', async () => {
      const proposal = await service.detect(text);
      expect(proposal).not.toBeNull();

      const sig = proposal?.signature;
      if (sig === undefined) throw new Error('Expected signature');

      service.markDeclined(sig);
      expect(service.isDeclined(sig)).toBe(true);

      // New service instance resets the in-memory store
      const freshService = new InferenceService('en', true);
      expect(freshService.isDeclined(sig)).toBe(false);
    });
  });

  describe('cross-language guard (FR-028)', () => {
    it('does not trigger on German text when lang=en', async () => {
      const service = new InferenceService('en', true);
      const proposal = await service.detect(
        'Anna und Ben heiraten am 14. Juni',
      );
      // English triggers must not match German vocabulary
      expect(proposal).toBeNull();
    });

    it('does not trigger on French text when lang=en', async () => {
      const service = new InferenceService('en', true);
      const proposal = await service.detect(
        'Anna et Ben se marient le 14 juin',
      );
      expect(proposal).toBeNull();
    });
  });

  describe('inference disabled (FR-019)', () => {
    it('returns null when enabled=false regardless of text content', async () => {
      const service = new InferenceService('en', false);
      const proposal = await service.detect(
        'Anna and Ben are getting married on June 14, 2026',
      );
      expect(proposal).toBeNull();
    });
  });
});
