import { describe, expect, it } from 'vitest';
import { seededRandom } from '@/shared/lib/random';
import { buildPuzzle, cellsOf, hideableWords, lineBetween, wordOnLine, type WordBankEntry } from './puzzle';

const seeded = (seed = 7) => seededRandom(seed);

const entry = (rank: number, text: string): WordBankEntry => ({ rank, text, translation: text.toUpperCase(), article: 'NONE' });
const BANK = ['huis', 'boek', 'stad', 'fiets', 'water', 'kaas', 'brood', 'melk', 'trein', 'koffie', 'eten', 'weten', 'zon', 'maan'].map((t, i) => entry(i, t));

describe('hideableWords', () => {
  it('keeps words with a sentence and 3 to 9 plain letters', () => {
    const bank = [entry(1, 'huis'), entry(2, 'de'), entry(3, 'één'), entry(4, 'boek'), entry(5, 'verantwoordelijk')];
    const sentences = ['huis', 'de', 'één', 'verantwoordelijk'].map((word) => ({ word, text: 'x.', translation: 'x' }));
    expect(hideableWords(bank, sentences).map((w) => w.text)).toEqual(['huis']);
  });
});

describe('lineBetween', () => {
  it('walks across, down and diagonally, in either direction', () => {
    expect(lineBetween({ r: 0, c: 0 }, { r: 0, c: 2 })).toEqual([{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }]);
    expect(lineBetween({ r: 2, c: 2 }, { r: 0, c: 0 })).toEqual([{ r: 2, c: 2 }, { r: 1, c: 1 }, { r: 0, c: 0 }]);
  });

  it('is null when the two cells are not on one line', () => {
    expect(lineBetween({ r: 0, c: 0 }, { r: 1, c: 2 })).toBeNull();
  });
});

describe('buildPuzzle', () => {
  const puzzle = buildPuzzle({ candidates: BANK, mine: new Set(['kaas']), random: seeded() });

  it('hides ten words, each readable in the grid, alphabetically listed', () => {
    expect(puzzle.words).toHaveLength(10);
    for (const w of puzzle.words) {
      expect(cellsOf(w).map(({ r, c }) => puzzle.letters[r]?.[c]).join('')).toBe(w.entry.text);
    }
    const texts = puzzle.words.map((w) => w.entry.text);
    expect(texts).toEqual([...texts].sort((a, b) => a.localeCompare(b)));
  });

  it('fills every cell with a letter', () => {
    expect(puzzle.letters).toHaveLength(12);
    expect(puzzle.letters.flat().every((ch) => /^[a-z]$/.test(ch))).toBe(true);
  });

  it('includes your own words and never a word inside another', () => {
    const texts = puzzle.words.map((w) => w.entry.text);
    expect(texts).toContain('kaas');
    expect(texts.includes('eten') && texts.includes('weten')).toBe(false);
  });

  it('is the same puzzle for the same random numbers', () => {
    expect(buildPuzzle({ candidates: BANK, mine: new Set(['kaas']), random: seeded() })).toEqual(puzzle);
  });
});

describe('wordOnLine', () => {
  const puzzle = buildPuzzle({ candidates: BANK, mine: new Set(), random: seeded(3) });
  const word = puzzle.words[0]!;
  const cells = cellsOf(word);
  const first = cells[0]!;
  const last = cells[cells.length - 1]!;

  it('finds a word selected first-to-last or last-to-first', () => {
    expect(wordOnLine(puzzle, lineBetween(first, last), new Set())).toBe(word);
    expect(wordOnLine(puzzle, lineBetween(last, first), new Set())).toBe(word);
  });

  it('ignores a word already found, a single cell and a line that is too short', () => {
    expect(wordOnLine(puzzle, lineBetween(first, last), new Set([word.entry.text]))).toBeUndefined();
    expect(wordOnLine(puzzle, [first], new Set())).toBeUndefined();
    expect(wordOnLine(puzzle, cells.slice(0, -1), new Set())).toBeUndefined();
  });
});

describe('an Arabic puzzle', () => {
  const words = ['كتاب', 'بيت', 'باب', 'قلم', 'سيارة', 'تمر', 'مكتب', 'حليب', 'قهوة', 'مدرسة'].map((t, i) => entry(i, t));

  it('hides the words by their grid letters and fills the rest with Arabic letters', () => {
    const puzzle = buildPuzzle({ candidates: words, mine: new Set(), random: seeded(4) });

    expect(puzzle.words.length).toBeGreaterThan(5);
    expect(puzzle.letters.flat().join('')).toMatch(/^[ء-ي]+$/);
    for (const w of puzzle.words) {
      expect(wordOnLine(puzzle, cellsOf(w), new Set())).toBe(w);
    }
  });
});
