import { describe, expect, it } from 'vitest';
import { words } from '@/test/fixtures';
import { buildDeck, ROUND_SIZE } from './reviewDeck';

const wordBank = [
  { rank: 1, text: 'de', translation: 'the', article: 'NONE' as const },
  { rank: 2, text: 'fiets', translation: 'bike', article: 'DE' as const },
  { rank: 3, text: 'huis', translation: 'house', article: 'HET' as const },
  { rank: 4, text: 'kinderen', translation: 'children', article: 'PLURAL' as const },
  { rank: 5, text: 'ja', translation: 'yes', article: 'NONE' as const },
  ...Array.from({ length: 20 }, (_, i) => ({ rank: 10 + i, text: `woord${i}`, translation: `word ${i}`, article: 'NONE' as const })),
];

describe('buildDeck', () => {
  it('reviews your weakest words and tops up to ten with new ones', () => {
    const deck = buildDeck({ words, wordBank, targetLanguage: 'nl-NL' });

    expect(deck).toHaveLength(ROUND_SIZE);
    expect(deck.filter((c) => c.kind === 'due').map((c) => (c.kind === 'due' ? c.wordId : ''))).toEqual([
      'eigenlijk', 'misschien', 'de-rekening', 'ophalen', 'de-fiets',
    ]);
  });

  it('skips function words, very short words and words you already have; adds the article', () => {
    const fresh = buildDeck({ words, wordBank, targetLanguage: 'nl-NL' }).flatMap((c) => (c.kind === 'new' ? [c.text] : []));

    expect(fresh.slice(0, 2)).toEqual(['het huis', 'de kinderen']);
    expect(fresh).not.toContain('de fiets');
    expect(fresh).not.toContain('ja');
  });

  it('spreads new words through the round', () => {
    const kinds = buildDeck({ words, wordBank, targetLanguage: 'nl-NL' }).map((c) => c.kind);

    expect(kinds.slice(0, 3)).toEqual(['due', 'due', 'new']);
  });
});
