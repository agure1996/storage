import { describe, expect, it } from 'vitest';
import { seededRandom } from '@/shared/lib/random';
import { cellsOf, crosswordWords, generateCrossword, numberAt, wordsAt, type WordBankEntry } from './crossword';

const noun = (rank: number, text: string, translation: string, article: WordBankEntry['article'] = 'DE'): WordBankEntry => ({ rank, text, translation, article });
const BANK = [
  noun(500, 'fiets', 'bike'),
  noun(501, 'huis', 'house', 'HET'),
  noun(502, 'stad', 'city'),
  noun(503, 'boek', 'book', 'HET'),
  noun(504, 'water', 'water', 'HET'),
  noun(505, 'tafel', 'table'),
  noun(506, 'raam', 'window', 'HET'),
  noun(507, 'kaas', 'cheese'),
  noun(508, 'brood', 'bread', 'HET'),
  noun(509, 'trein', 'train'),
  noun(510, 'straat', 'street'),
  noun(511, 'deur', 'door'),
  noun(512, 'appel', 'apple'),
  noun(513, 'vriend', 'friend'),
];

describe('crosswordWords', () => {
  const sentences = (...words: string[]) => words.map((word) => ({ word, text: 'x.', translation: 'x' }));

  it('keeps nouns, verbs and common words that have a sentence', () => {
    const bank = [noun(900, 'fiets', 'bike'), noun(901, 'werken', 'to work', 'NONE'), noun(10, 'mooi', 'beautiful', 'NONE'), noun(902, 'snel', 'fast', 'NONE')];
    expect(crosswordWords(bank, sentences('fiets', 'werken', 'mooi', 'snel'), 'nl-NL').map((w) => w.text)).toEqual(['fiets', 'werken', 'mooi']);
  });

  it('drops function words, words the same in English, and words without a sentence', () => {
    const bank = [noun(1, 'voor', 'for', 'NONE'), noun(2, 'hotel', 'hotel', 'HET'), noun(3, 'boek', 'book', 'HET')];
    expect(crosswordWords(bank, sentences('voor', 'hotel'), 'nl-NL')).toEqual([]);
  });
});

describe('generateCrossword', () => {
  const puzzle = generateCrossword({ candidates: BANK, mine: new Set(['kaas']), random: seededRandom(5) });

  it('places several words, each spelled out in the solution', () => {
    expect(puzzle.words.length).toBeGreaterThanOrEqual(6);
    for (const w of puzzle.words) {
      expect(cellsOf(w).map(({ r, c }) => puzzle.solution[r]?.[c]).join('')).toBe(w.entry.text);
    }
  });

  it('connects every word: each one crosses another', () => {
    for (const w of puzzle.words) {
      expect(cellsOf(w).some(({ r, c }) => wordsAt(puzzle, r, c).length > 1)).toBe(true);
    }
  });

  it('is trimmed to its own size and numbered in reading order', () => {
    expect(puzzle.solution).toHaveLength(puzzle.rows);
    expect(puzzle.solution.some((row) => row[0])).toBe(true);
    expect(puzzle.solution[0]?.some(Boolean)).toBe(true);
    const starts = puzzle.words.map((w) => ({ at: w.r * 100 + w.c, num: w.num }));
    const byPosition = [...starts].sort((a, b) => a.at - b.at).map((s) => s.num);
    expect(byPosition).toEqual([...byPosition].sort((a, b) => a - b));
    expect(numberAt(puzzle, puzzle.words[0]!.r, puzzle.words[0]!.c)).toBe(1);
  });

  it('returns an empty puzzle when there are no words', () => {
    expect(generateCrossword({ candidates: [], mine: new Set() }).words).toEqual([]);
  });
});

describe('an Arabic crossword', () => {
  const ar = (rank: number, text: string, translation: string, dialect?: string): WordBankEntry => ({ rank, text, translation, article: 'NONE', dialect });
  const bank = [
    ar(1, 'كِتَاب', 'book'),
    ar(2, 'بَيْت', 'house', 'بِيت'),
    ar(3, 'بَاب', 'door'),
    ar(4, 'قَلَم', 'pen'),
    ar(5, 'سَيَّارَة', 'car'),
    ar(6, 'تَمْر', 'dates'),
    ar(7, 'مَكْتَب', 'office'),
    ar(8, 'أَب', 'father'),
    ar(9, 'مِنْ فَضْلِكَ', 'please'),
  ];
  // As useGridText does for MSA: no vowel marks, plain alif.
  const msa = (e: WordBankEntry) => e.text.replace(/[ً-ْ]/g, '').replace(/[أإآ]/g, 'ا');

  it('keeps one-word entries of three or more letters, by their grid letters', () => {
    const sentences = bank.map((w) => ({ word: w.text, text: 'x.', translation: 'x' }));
    expect(crosswordWords(bank, sentences, 'ar-SA', msa).map((w) => w.translation)).toEqual(['book', 'house', 'door', 'pen', 'car', 'dates', 'office']);
  });

  it('takes rarer words too, since an Arabic bank has no articles to pick nouns by', () => {
    const rare = [ar(900, 'قَمَر', 'moon'), ar(901, 'جَبَل', 'mountain')];
    expect(crosswordWords(rare, rare.map((w) => ({ word: w.text, text: 'x.', translation: 'x' })), 'ar-SA', msa)).toHaveLength(2);
  });

  it('fills the grid with letters only, no vowel marks, each word spelled by its answer', () => {
    const candidates = crosswordWords(bank, bank.map((w) => ({ word: w.text, text: 'x.', translation: 'x' })), 'ar-SA', msa);
    const puzzle = generateCrossword({ candidates, mine: new Set(), random: seededRandom(3), gridText: msa });

    expect(puzzle.words.length).toBeGreaterThan(2);
    for (const w of puzzle.words) {
      expect(cellsOf(w).map(({ r, c }) => puzzle.solution[r]?.[c]).join('')).toBe(msa(w.entry));
    }
    expect(puzzle.solution.flat().filter(Boolean).join('')).toMatch(/^[ء-ي]+$/);
  });
});
