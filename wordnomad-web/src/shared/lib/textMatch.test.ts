import { describe, expect, it } from 'vitest';
import { editDistance, meaningMatches, normalise, scoreSpeech, similarity, wordDiff } from './textMatch';

describe('text matching', () => {
  it('ignores case, punctuation and spacing', () => {
    expect(normalise('  Hoe GAAT het? ')).toBe('hoe gaat het');
    expect(similarity('Dag!', 'dag')).toBe(1);
  });

  it('counts letter edits', () => {
    expect(editDistance('fiets', 'fits')).toBe(1);
    expect(editDistance('', 'abc')).toBe(3);
  });

  it('accepts any listed meaning, without "to" or "the", with a small typo', () => {
    expect(meaningMatches('to work / to function', 'function')).toBe(true);
    expect(meaningMatches('the bicycle (bike)', 'bicyle')).toBe(true); // one letter missing is fine
    expect(meaningMatches('the bicycle', 'bicycel')).toBe(false); // two letters swapped counts as two edits
    expect(meaningMatches('the house', 'car')).toBe(false);
  });

  it('marks words in the wrong place', () => {
    expect(wordDiff('Ik woon hier', 'ik woon daar').map((w) => w.right)).toEqual([true, true, false]);
  });

  it('scores speech with the closest guess and lists missed words', () => {
    const score = scoreSpeech('Ik werk in Veldhoven', ['ik werk in feldhoven', 'ik werk']);
    expect(score.heard).toBe('ik werk in feldhoven');
    expect(score.percent).toBeGreaterThanOrEqual(90);
    expect(score.words.map((w) => w.heard)).toEqual([true, true, true, true]);
    expect(scoreSpeech('de rekening', ['de krant']).words[1]).toEqual({ word: 'rekening', heard: false });
  });
});

describe('Arabic', () => {
  it('ignores vowel marks, alef hamza forms and Arabic punctuation', () => {
    expect(normalise('أُرِيدُ قَهْوَةً، مِنْ فَضْلِكَ؟')).toBe('اريد قهوة من فضلك');
    expect(similarity('مَرْحَبًا', 'مرحبا')).toBe(1);
  });
});
