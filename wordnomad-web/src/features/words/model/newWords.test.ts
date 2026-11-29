import { describe, expect, it } from 'vitest';
import type { Schemas } from '@/shared/api/client';
import { markNewWords, newWordGlossary } from './newWords';

const entry = (rank: number, text: string, translation: string): Schemas['WordBankEntry'] => ({ rank, text, translation, article: 'NONE' });
const bank = [entry(3, 'heb', 'have'), entry(400, 'rekening', 'bill'), entry(500, 'fiets', 'bike'), entry(600, 'graag', 'gladly')];

describe('newWordGlossary', () => {
  it('leaves out the most common words and the ones you know', () => {
    const glossary = newWordGlossary(bank, [
      { text: 'de fiets', currentScore: 80 },
      { text: 'graag', currentScore: 20 },
    ]);
    expect([...glossary.keys()]).toEqual(['rekening', 'graag']);
  });
});

describe('markNewWords', () => {
  it('splits out new words with their meaning and keeps the rest as text', () => {
    const glossary = new Map([['rekening', 'bill']]);
    expect(markNewWords('De Rekening, graag.', glossary)).toEqual([{ text: 'De ' }, { text: 'Rekening', meaning: 'bill' }, { text: ', graag.' }]);
    expect(markNewWords('Hallo!', glossary)).toEqual([{ text: 'Hallo!' }]);
  });
});
