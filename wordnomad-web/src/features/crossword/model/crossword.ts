import { isFunctionWord } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { shuffle, type Random } from '@/shared/lib/random';

export type WordBankEntry = Schemas['WordBankEntry'];
export type Direction = 'across' | 'down';

export interface Cell {
  r: number;
  c: number;
}

/** A word in the crossword: where it starts, which way it runs, and its clue number. */
export interface ClueWord {
  entry: WordBankEntry;
  /**
   * The letters in the grid, when they differ from the bank's text: for Arabic, the learner's main form (Khaleeji or
   * MSA) without vowel marks and with plain alif, one letter per square. Left out, the answer is the entry's text.
   */
  answer?: string;
  r: number;
  c: number;
  dir: Direction;
  num: number;
}

export interface Crossword {
  rows: number;
  cols: number;
  /** solution[row][column]: the letter, or null for a black square. */
  solution: (string | null)[][];
  /** In reading order: by row, then column. */
  words: ClueWord[];
}

const AREA = 15;
const TARGET = 10;
const ATTEMPTS = 30;
const MINE_PER_PUZZLE = 5;
const COMMON_RANK = 400;

export const wordKey = (w: Pick<ClueWord, 'dir' | 'num'>) => `${w.dir}-${w.num}`;
export const cellKey = (r: number, c: number) => `${r},${c}`;

/** The letters this word fills in, one per square. */
export function answerOf(w: Pick<ClueWord, 'entry' | 'answer'>): string {
  return w.answer ?? w.entry.text;
}

export function cellsOf(w: Pick<ClueWord, 'r' | 'c' | 'dir' | 'entry' | 'answer'>): Cell[] {
  return [...answerOf(w)].map((_, k) => (w.dir === 'down' ? { r: w.r + k, c: w.c } : { r: w.r, c: w.c + k }));
}

/** 3 to 9 letters of one alphabet: Latin lower case, or Arabic (no vowel marks, no spaces). */
export function isPlainWord(answer: string): boolean {
  return /^(?:[a-z]{3,9}|[\u0621-\u063F\u0641-\u064A]{3,9})$/.test(answer);
}

/** The words that pass through a square (one, or two where words cross). */
export function wordsAt(puzzle: Crossword, r: number, c: number): ClueWord[] {
  return puzzle.words.filter((w) => cellsOf(w).some((cell) => cell.r === r && cell.c === c));
}

/**
 * Words that make good clues: 3 to 9 plain letters, not a function word, not the same in both languages
 * ("hotel"), and with an example sentence. Nouns, verbs ("to …") and the 400 most common words only, in a word bank
 * that marks nouns with an article (Dutch); a bank without articles (Arabic) is hand-picked, so every word counts.
 * `gridText` gives the letters that would go in the grid (see ClueWord.answer).
 */
export function crosswordWords(
  wordBank: WordBankEntry[],
  sentences: Schemas['ExampleSentence'][],
  targetLanguage: string,
  gridText: (entry: WordBankEntry) => string = (entry) => entry.text,
): WordBankEntry[] {
  const withSentence = new Set(sentences.map((s) => s.word));
  const marksNouns = wordBank.some((w) => w.article !== 'NONE');
  const sameInBoth = (w: WordBankEntry) => {
    const meaning = w.translation.toLowerCase().replace(/^to /, '');
    return meaning === w.text || meaning.startsWith(`${w.text} `) || meaning.startsWith(`${w.text}/`);
  };
  return wordBank.filter(
    (w) =>
      isPlainWord(gridText(w)) &&
      withSentence.has(w.text) &&
      !isFunctionWord(targetLanguage, w.text) &&
      !sameInBoth(w) &&
      (!marksNouns || w.article !== 'NONE' || w.translation.startsWith('to ') || w.rank <= COMMON_RANK),
  );
}

interface Placed {
  entry: WordBankEntry;
  answer: string;
  r: number;
  c: number;
  dir: Direction;
}

class Grid {
  readonly letters: (string | null)[][] = Array.from({ length: AREA }, () => Array<string | null>(AREA).fill(null));
  /** Squares already used by an across word / a down word: a new word may cross them, never run along them. */
  private readonly used = { across: new Set<string>(), down: new Set<string>() };

  at(r: number, c: number) {
    return r >= 0 && c >= 0 && r < AREA && c < AREA ? (this.letters[r]?.[c] ?? null) : null;
  }

  put(w: Placed) {
    cellsOf(w).forEach(({ r, c }, k) => {
      (this.letters[r] as (string | null)[])[c] = w.answer[k] as string;
      this.used[w.dir].add(cellKey(r, c));
    });
  }

  /** How many letters a word would share with words already there; 0 when it can't go there. */
  crossings(text: string, r: number, c: number, dir: Direction): number {
    const [dr, dc] = dir === 'down' ? [1, 0] : [0, 1];
    const endR = r + dr * (text.length - 1);
    const endC = c + dc * (text.length - 1);
    if (r < 0 || c < 0 || endR >= AREA || endC >= AREA) return 0;
    if (this.at(r - dr, c - dc) || this.at(endR + dr, endC + dc)) return 0; // touching another word end-on
    let shared = 0;
    for (let k = 0; k < text.length; k++) {
      const rr = r + dr * k;
      const cc = c + dc * k;
      const there = this.at(rr, cc);
      if (there) {
        if (there !== text[k] || this.used[dir].has(cellKey(rr, cc))) return 0;
        shared++;
      } else if (dir === 'across' ? this.at(rr - 1, cc) || this.at(rr + 1, cc) : this.at(rr, cc - 1) || this.at(rr, cc + 1)) {
        return 0; // a new letter may not sit right beside another word
      }
    }
    return shared;
  }

  /** The place that crosses the most letters (ties broken at random). A word that crosses nothing isn't placed. */
  bestSpot(text: string, random: Random): Omit<Placed, 'entry' | 'answer'> | null {
    const options: (Omit<Placed, 'entry' | 'answer'> & { shared: number })[] = [];
    this.letters.forEach((row, r) =>
      row.forEach((letter, c) => {
        if (!letter) return;
        [...text].forEach((ch, k) => {
          if (ch !== letter) return;
          for (const dir of ['across', 'down'] as const) {
            const start = dir === 'down' ? { r: r - k, c } : { r, c: c - k };
            const shared = this.crossings(text, start.r, start.c, dir);
            if (shared > 0) options.push({ ...start, dir, shared });
          }
        });
      }),
    );
    const best = shuffle(options, random).sort((a, b) => b.shared - a.shared)[0];
    return best ? { r: best.r, c: best.c, dir: best.dir } : null;
  }
}

/**
 * Builds a crossword of up to ten words: up to five of yours, the rest common ones. The first word goes across the
 * middle; every next word must cross one already placed. The best of a few tries is trimmed to its own size and
 * numbered in reading order, as in a newspaper.
 */
export function generateCrossword({
  candidates,
  mine,
  random = Math.random,
  target = TARGET,
  gridText = (entry) => entry.text,
}: {
  candidates: WordBankEntry[];
  mine: Set<string>;
  random?: Random;
  target?: number;
  gridText?: (entry: WordBankEntry) => string;
}): Crossword {
  const pool = candidates.map((entry) => ({ entry, answer: gridText(entry) }));
  const order = [...shuffle(pool.filter((w) => mine.has(w.entry.text)), random).slice(0, MINE_PER_PUZZLE), ...shuffle(pool.filter((w) => !mine.has(w.entry.text)), random)].slice(0, 80);
  if (!order.length) return { rows: 0, cols: 0, solution: [], words: [] };

  let best: { grid: Grid; placed: Placed[] } | null = null;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const list = attempt ? shuffle(order, random) : order;
    const grid = new Grid();
    const first = list.find((w) => w.answer.length >= 5) ?? (list[0] as (typeof list)[number]);
    const placed: Placed[] = [{ ...first, r: Math.floor(AREA / 2), c: Math.floor((AREA - first.answer.length) / 2), dir: 'across' }];
    grid.put(placed[0] as Placed);
    for (const candidate of list) {
      if (placed.length >= target) break;
      if (placed.some((p) => p.answer === candidate.answer)) continue;
      const spot = grid.bestSpot(candidate.answer, random);
      if (spot) {
        const word = { ...candidate, ...spot };
        grid.put(word);
        placed.push(word);
      }
    }
    if (!best || placed.length > best.placed.length) best = { grid, placed };
    if (placed.length >= target) break;
  }
  return trimAndNumber(best as { grid: Grid; placed: Placed[] });
}

function trimAndNumber({ grid, placed }: { grid: Grid; placed: Placed[] }): Crossword {
  const filled = grid.letters.flatMap((row, r) => row.flatMap((letter, c) => (letter ? [{ r, c }] : [])));
  const top = Math.min(...filled.map((f) => f.r));
  const left = Math.min(...filled.map((f) => f.c));
  const rows = Math.max(...filled.map((f) => f.r)) - top + 1;
  const cols = Math.max(...filled.map((f) => f.c)) - left + 1;
  const solution = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => grid.at(r + top, c + left)));

  const moved = placed.map((p) => ({ ...p, r: p.r - top, c: p.c - left })).sort((a, b) => a.r - b.r || a.c - b.c);
  const numbers = new Map<string, number>();
  const words = moved.map((p) => {
    const key = cellKey(p.r, p.c);
    if (!numbers.has(key)) numbers.set(key, numbers.size + 1);
    return { ...p, num: numbers.get(key) as number };
  });
  return { rows, cols, solution, words };
}

/** The clue number printed in a square, if a word starts there. */
export function numberAt(puzzle: Crossword, r: number, c: number): number | undefined {
  return puzzle.words.find((w) => w.r === r && w.c === c)?.num;
}
