import { afterEach, describe, expect, it } from 'vitest';
import { pairKey, readPairLocal, writePairLocal } from './storage';

const dutch = { source: 'en-GB', target: 'nl-NL' };
const arabic = { source: 'en-GB', target: 'ar-SA' };

describe('per-pair storage', () => {
  afterEach(() => window.localStorage.clear());

  it('keeps each language pair apart', () => {
    writePairLocal('wordnomad.x', dutch, 'nl');
    writePairLocal('wordnomad.x', arabic, 'ar');

    expect(pairKey('wordnomad.x', arabic)).toBe('wordnomad.x.en-GB>ar-SA');
    expect(readPairLocal('wordnomad.x', dutch)).toBe('nl');
    expect(readPairLocal('wordnomad.x', arabic)).toBe('ar');
  });

  it('Dutch still finds what was saved before keys had a pair; other languages never see it', () => {
    window.localStorage.setItem('wordnomad.x', 'saved before languages');

    expect(readPairLocal('wordnomad.x', dutch)).toBe('saved before languages');
    expect(readPairLocal('wordnomad.x', arabic)).toBeNull();
  });
});
