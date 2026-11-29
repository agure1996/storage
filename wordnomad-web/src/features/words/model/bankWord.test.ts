import { describe, expect, it } from 'vitest';
import { bareWord, withArticle } from './bankWord';

describe('bankWord', () => {
  it('strips the article and hint brackets', () => {
    expect(bareWord('De fiets (bike)')).toBe('fiets');
    expect(bareWord('het boek')).toBe('boek');
    expect(bareWord('eigenlijk')).toBe('eigenlijk');
  });

  it('writes nouns with their article; plurals take "de"', () => {
    expect(withArticle({ text: 'boek', article: 'HET' })).toBe('het boek');
    expect(withArticle({ text: 'kinderen', article: 'PLURAL' })).toBe('de kinderen');
    expect(withArticle({ text: 'werken', article: 'NONE' })).toBe('werken');
  });
});
