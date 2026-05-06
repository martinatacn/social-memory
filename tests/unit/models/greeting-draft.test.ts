import { describe, it, expect } from 'vitest';
import { wasEdited } from '../../../src/models/greeting-draft.js';
import type { GreetingDraft } from '../../../src/models/greeting-draft.js';

function makeDraft(overrides: Partial<GreetingDraft> = {}): GreetingDraft {
  return {
    id: 1,
    occurrence_id: 10,
    language: 'en',
    tone: 'warm',
    template_variant_id: 'en-bday-warm-1',
    body: 'Happy Birthday, Alice!',
    status: 'proposed',
    edited_body: null,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('wasEdited', () => {
  it('returns false when edited_body is null', () => {
    expect(wasEdited(makeDraft({ edited_body: null }))).toBe(false);
  });

  it('returns false when edited_body is undefined (coerced)', () => {
    // Cast to any to simulate undefined coming from an external source
    const draft = makeDraft({ edited_body: null });
    const draftWithUndefined = { ...draft, edited_body: undefined } as unknown as GreetingDraft;
    expect(wasEdited(draftWithUndefined)).toBe(false);
  });

  it('returns true when edited_body is a non-empty string', () => {
    expect(wasEdited(makeDraft({ edited_body: 'Custom birthday message!' }))).toBe(true);
  });

  it('returns true when edited_body is an empty string', () => {
    expect(wasEdited(makeDraft({ edited_body: '' }))).toBe(true);
  });

  it('returns true for a multi-line edited_body', () => {
    expect(wasEdited(makeDraft({ edited_body: 'Line 1\nLine 2' }))).toBe(true);
  });

  it('draft with edited status and edited_body returns true', () => {
    expect(wasEdited(makeDraft({ status: 'edited', edited_body: 'My custom text' }))).toBe(true);
  });

  it('approved draft without edit returns false', () => {
    expect(wasEdited(makeDraft({ status: 'approved', edited_body: null }))).toBe(false);
  });
});
