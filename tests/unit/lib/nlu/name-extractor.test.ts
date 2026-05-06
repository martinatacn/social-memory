import { describe, it, expect } from 'vitest';
import { extractNames } from '../../../../src/lib/nlu/name-extractor.js';

describe('extractNames', () => {
  it('returns both names from "Anna and Ben are getting married"', () => {
    const text = 'Anna and Ben are getting married';
    const triggerIndex = text.indexOf('married');
    const result = extractNames(text, triggerIndex);
    expect(result.names).toContain('Anna');
    expect(result.names).toContain('Ben');
  });

  it('rawText equals the original input text', () => {
    const text = 'Anna and Ben are getting married';
    const triggerIndex = text.indexOf('married');
    const result = extractNames(text, triggerIndex);
    expect(result.rawText).toBe(text);
  });

  it('filters out common stop words (And, The, Is, Are)', () => {
    const text = 'Anna and Ben are getting married';
    const triggerIndex = text.indexOf('married');
    const result = extractNames(text, triggerIndex);
    expect(result.names).not.toContain('And');
    expect(result.names).not.toContain('Are');
  });

  it('returns empty array for empty text', () => {
    const result = extractNames('', 0);
    expect(result.names).toHaveLength(0);
  });

  it('returns empty array when text has no capitalized proper nouns', () => {
    const result = extractNames('hello world how are you', 0);
    expect(result.names).toHaveLength(0);
  });

  it('returns at most 3 names', () => {
    const text = 'Alice Bob Charlie Dave Emma Frank George is here';
    const triggerIndex = text.indexOf('here');
    const result = extractNames(text, triggerIndex);
    expect(result.names.length).toBeLessThanOrEqual(3);
  });

  it('ignores pure numbers', () => {
    const text = 'Maria turns 30 today';
    const triggerIndex = text.indexOf('today');
    const result = extractNames(text, triggerIndex);
    expect(result.names).not.toContain('30');
  });

  it('ignores short all-caps tokens (abbreviations)', () => {
    const text = 'We are at NYC celebrating John';
    const triggerIndex = text.indexOf('John');
    const result = extractNames(text, triggerIndex);
    // NYC is 3 chars, all caps — should be excluded
    expect(result.names).not.toContain('NYC');
    expect(result.names).toContain('John');
  });

  it('single name in text is extracted', () => {
    const text = 'Sophie is getting married';
    const triggerIndex = text.indexOf('married');
    const result = extractNames(text, triggerIndex);
    expect(result.names).toContain('Sophie');
  });

  it('name at beginning of sentence extracted', () => {
    const text = 'Thomas just had a baby';
    const triggerIndex = text.indexOf('baby');
    const result = extractNames(text, triggerIndex);
    expect(result.names).toContain('Thomas');
  });

  it('filters out English month names', () => {
    const text = 'Maria is born in January';
    const triggerIndex = text.indexOf('January');
    const result = extractNames(text, triggerIndex);
    expect(result.names).not.toContain('January');
    expect(result.names).toContain('Maria');
  });

  it('filters out English day names', () => {
    const text = 'We celebrate on Monday with Clara';
    const triggerIndex = text.indexOf('Clara');
    const result = extractNames(text, triggerIndex);
    expect(result.names).not.toContain('Monday');
    expect(result.names).toContain('Clara');
  });

  it('triggerIndex=0 still extracts names in the window', () => {
    const text = 'Peter and Maria are celebrating';
    const result = extractNames(text, 0);
    // Both names should still be found (window starts from 0)
    expect(result.names).toContain('Peter');
  });

  it('tokens shorter than 2 chars are excluded', () => {
    const text = 'A B celebrate with Lena';
    const triggerIndex = text.indexOf('Lena');
    const result = extractNames(text, triggerIndex);
    expect(result.names).not.toContain('A');
    expect(result.names).not.toContain('B');
  });
});
