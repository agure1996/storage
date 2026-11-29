import { describe, expect, it } from 'vitest';
import { comprehensionMatches, markDictation } from './marking';
import type { PracticeItem } from './practiceItem';

const entry = { word: { rank: 1, text: 'fiets', translation: 'bike', article: 'DE' as const }, sentence: { word: 'fiets', text: 'Ik ga met de fiets.', translation: "I'm going by bike." } };
const word: PracticeItem = { entry, text: 'fiets', translation: 'bike / bicycle', kind: 'word' };
const sentence: PracticeItem = { entry, text: 'Ik ga met de fiets.', translation: "I'm going by bike.", kind: 'sentence' };

describe('markDictation', () => {
  it('is right regardless of case and punctuation', () => {
    expect(markDictation(sentence, 'ik ga met de fiets')).toEqual({ result: 'right' });
  });

  it('calls one letter off "almost" for a word, two for a sentence', () => {
    expect(markDictation(word, 'fits')).toEqual({ result: 'almost', lettersOff: 1 });
    expect(markDictation(word, 'fist')).toEqual({ result: 'wrong' });
    expect(markDictation(sentence, 'ik ga met de fits')).toEqual({ result: 'almost', lettersOff: 1 });
    expect(markDictation(word, '  ')).toEqual({ result: 'gave-up' });
  });
});

describe('comprehensionMatches', () => {
  it('accepts any listed meaning of a word', () => {
    expect(comprehensionMatches(word, 'Bicycle')).toBe(true);
    expect(comprehensionMatches(word, 'car')).toBe(false);
  });

  it('needs most of a sentence', () => {
    expect(comprehensionMatches(sentence, "i'm going by bike")).toBe(true);
    expect(comprehensionMatches(sentence, 'I go')).toBe(false);
  });
});
