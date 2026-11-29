import { describe, expect, it } from 'vitest';
import { guessArticle, searchDictionary, spokenForm, type WordBankEntry } from './dictionary';

const bank: WordBankEntry[] = [
  { rank: 1, text: 'de', translation: 'the', article: 'NONE' },
  { rank: 2, text: 'huis', translation: 'house', article: 'HET' },
  { rank: 3, text: 'boek', translation: 'book', article: 'HET' },
  { rank: 4, text: 'fiets', translation: 'bike', article: 'DE' },
  { rank: 5, text: 'kinderen', translation: 'children', article: 'PLURAL' },
  { rank: 6, text: 'huisje', translation: 'little house', article: 'HET' },
];

describe('searchDictionary', () => {
  it('shows nouns by default and filters by article', () => {
    expect(searchDictionary(bank, 'nouns', '').map((e) => e.text)).toEqual(['huis', 'boek', 'fiets', 'kinderen', 'huisje']);
    expect(searchDictionary(bank, 'HET', '').map((e) => e.text)).toEqual(['huis', 'boek', 'huisje']);
  });

  it('ranks exact matches first and finds English meanings', () => {
    expect(searchDictionary(bank, 'nouns', 'huis').map((e) => e.text)).toEqual(['huis', 'huisje']);
    expect(searchDictionary(bank, 'nouns', 'house').map((e) => e.text)).toEqual(['huis', 'huisje']);
  });
});

describe('guessArticle', () => {
  it('takes the article of the last part of a compound', () => {
    expect(guessArticle(bank, 'kookboek')?.text).toBe('boek');
    expect(guessArticle(bank, 'boek')).toBeNull();
    expect(guessArticle(bank, 'xyz')).toBeNull();
  });
});

describe('spokenForm', () => {
  it('says plurals with de', () => {
    expect(spokenForm(bank[4]!)).toBe('de kinderen');
    expect(spokenForm(bank[1]!)).toBe('het huis');
  });
});
