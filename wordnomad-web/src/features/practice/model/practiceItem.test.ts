import { describe, expect, it } from 'vitest';
import { buildPool, pickItem, scriptOf } from './practiceItem';

const bank = [
  { rank: 1, text: 'fiets', translation: 'bike', article: 'DE' as const },
  { rank: 2, text: 'huis', translation: 'house', article: 'HET' as const },
  { rank: 3, text: "zo'n", translation: 'such a', article: 'NONE' as const },
  { rank: 4, text: 'werk', translation: 'work', article: 'HET' as const },
];
const sentences = [
  { word: 'fiets', text: 'Ik ga met de fiets.', translation: "I'm going by bike." },
  { word: 'huis', text: 'Het huis is groot.', translation: 'The house is big.' },
  { word: "zo'n", text: "Zo'n mooie dag!", translation: 'Such a nice day!' },
];

describe('buildPool', () => {
  it('keeps plain words that have a sentence', () => {
    expect(buildPool(bank, sentences).map((e) => e.word.text)).toEqual(['fiets', 'huis']);
  });
});

describe('buildPool in Arabic', () => {
  it('keeps one-word Arabic entries (vowel marks allowed) and gives their script help', () => {
    const arabic = [
      { rank: 1, text: 'بَيْت', translation: 'house', article: 'NONE' as const, transliteration: 'bayt', dialect: 'بِيت', dialectTransliteration: 'bēt' },
      { rank: 2, text: 'مِنْ فَضْلِكَ', translation: 'please', article: 'NONE' as const },
    ];
    const lines = [
      { word: 'بَيْت', text: 'هَذَا بَيْتِي.', translation: 'This is my house.', dialect: 'هَذَا بِيتِي.' },
      { word: 'مِنْ فَضْلِكَ', text: 'مَاءً مِنْ فَضْلِكَ.', translation: 'Water, please.' },
    ];
    const pool = buildPool(arabic, lines);
    expect(pool.map((e) => e.word.text)).toEqual(['بَيْت']);
    const word = pickItem({ pool, level: 'WORDS', myWords: new Set(), recent: [], random: () => 0 });
    expect(word && scriptOf(word)).toEqual({ text: 'بَيْت', transliteration: 'bayt', dialect: 'بِيت', dialectTransliteration: 'bēt' });
    const sentence = pickItem({ pool, level: 'SENTENCES', myWords: new Set(), recent: [], random: () => 0 });
    expect(sentence && scriptOf(sentence).dialect).toBe('هَذَا بِيتِي.');
  });
});

describe('pickItem', () => {
  const pool = buildPool(bank, sentences);

  it('asks the word or its sentence depending on the level', () => {
    expect(pickItem({ pool, level: 'WORDS', myWords: new Set(), recent: [], random: () => 0 })).toMatchObject({ text: 'fiets', kind: 'word' });
    expect(pickItem({ pool, level: 'SENTENCES', myWords: new Set(), recent: [], random: () => 0 })).toMatchObject({ text: 'Ik ga met de fiets.', kind: 'sentence' });
  });

  it('prefers your own words 40% of the time and skips recent ones', () => {
    expect(pickItem({ pool, level: 'WORDS', myWords: new Set(['huis']), recent: [], random: () => 0.1 })?.text).toBe('huis');
    expect(pickItem({ pool, level: 'WORDS', myWords: new Set(), recent: ['fiets'], random: () => 0.5 })?.text).toBe('huis');
  });
});
