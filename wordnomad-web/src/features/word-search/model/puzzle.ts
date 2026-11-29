import type { Schemas } from '@/shared/api/client';
import { shuffle, type Random } from '@/shared/lib/random';

export type WordBankEntry = Schemas['WordBankEntry'];

export interface Cell {
  r: number;
  c: number;
}

/** A word placed in the grid: where it starts and which way it reads. */
export interface HiddenWord {
  entry: WordBankEntry;
  /** The letters in the grid when they differ from the bank's text (Arabic: main form, no vowel marks). */
  answer?: string;
  start: Cell;
  step: Cell;
}

export interface Puzzle {
  size: number;
  /** letters[row][column], lowercase. */
  letters: string[][];
  /** Alphabetical, the order of the "find these words" list. */
  words: HiddenWord[];
}

export const GRID_SIZE = 12;
export const WORD_COUNT = 10;
const MINE_PER_PUZZLE = 4;
const ATTEMPTS = 20;

/** Words always read forwards: right, down, down-right and up-right. */
const STEPS: Cell[] = [
  { r: 0, c: 1 },
  { r: 1, c: 0 },
  { r: 1, c: 1 },
  { r: -1, c: 1 },
];

/** Filler letters, weighted roughly like Dutch text so the real words don't stand out. */
const FILLER = 'eeeeeeeeeennnnnnaaaaaatttttiiiiirrrrrooooodddddsssslllllggghhhkkkmmmuuuvvvwwbbppjjzzcf';
/** The same for Arabic: common letters (alif, lam, meem, ya, waw, noon …) more often than rare ones. */
const ARABIC_FILLER = 'اااااااالللللللمممممييييييوووووننننننررررتتتتتببببعععععهههددددسسسككككففففقققحححجججششصصخخزززطذغثضظئءؤةةى';

/** The letters this word fills in. */
export function answerOf(word: Pick<HiddenWord, 'entry' | 'answer'>): string {
  return word.answer ?? word.entry.text;
}

/** 3 to 9 letters of one alphabet: Latin lower case, or Arabic (no vowel marks, no spaces). */
function isPlainWord(answer: string): boolean {
  return /^(?:[a-z]{3,9}|[\u0621-\u063F\u0641-\u064A]{3,9})$/.test(answer);
}

/**
 * Words that can be hidden: in the word bank, with an example sentence to show once found, 3 to 9 plain letters.
 * `gridText` gives the letters that would go in the grid (see HiddenWord.answer).
 */
export function hideableWords(wordBank: WordBankEntry[], sentences: Schemas['ExampleSentence'][], gridText: (entry: WordBankEntry) => string = (e) => e.text): WordBankEntry[] {
  const withSentence = new Set(sentences.map((s) => s.word));
  return wordBank.filter((w) => withSentence.has(w.text) && isPlainWord(gridText(w)));
}

export function cellsOf(word: Pick<HiddenWord, 'entry' | 'answer' | 'start' | 'step'>): Cell[] {
  return [...answerOf(word)].map((_, k) => ({ r: word.start.r + word.step.r * k, c: word.start.c + word.step.c * k }));
}

export const sameCell = (a: Cell, b: Cell) => a.r === b.r && a.c === b.c;

/** The cells from a to b if they lie on one straight line (across, down or diagonal), otherwise null. */
export function lineBetween(a: Cell, b: Cell): Cell[] | null {
  const rows = Math.abs(b.r - a.r);
  const cols = Math.abs(b.c - a.c);
  if (!(rows === 0 || cols === 0 || rows === cols)) return null;
  const dr = Math.sign(b.r - a.r);
  const dc = Math.sign(b.c - a.c);
  return Array.from({ length: Math.max(rows, cols) + 1 }, (_, k) => ({ r: a.r + dr * k, c: a.c + dc * k }));
}

/**
 * Makes a puzzle: up to four of your own words, the rest new ones, never one word inside another ("eten" and
 * "weten"). Some placements are tried and the one that fits the most words wins; empty cells get filler letters.
 */
export function buildPuzzle({
  candidates,
  mine,
  size = GRID_SIZE,
  count = WORD_COUNT,
  random = Math.random,
  gridText = (entry) => entry.text,
}: {
  candidates: WordBankEntry[];
  mine: Set<string>;
  size?: number;
  count?: number;
  random?: Random;
  gridText?: (entry: WordBankEntry) => string;
}): Puzzle {
  const fits = candidates.map((entry) => ({ entry, answer: gridText(entry) })).filter((w) => w.answer.length <= size);
  const order = [...shuffle(fits.filter((w) => mine.has(w.entry.text)), random).slice(0, MINE_PER_PUZZLE), ...shuffle(fits.filter((w) => !mine.has(w.entry.text)), random)];
  const filler = fits.some((w) => /[\u0600-\u06FF]/.test(w.answer)) ? ARABIC_FILLER : FILLER;

  let best: { letters: string[][]; words: HiddenWord[] } | null = null;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const letters = Array.from({ length: size }, () => Array<string>(size).fill(''));
    const words: HiddenWord[] = [];
    for (const candidate of attempt ? shuffle(order, random) : order) {
      if (words.length >= count) break;
      const { answer } = candidate;
      if (words.some((p) => answerOf(p).includes(answer) || answer.includes(answerOf(p)))) continue;
      const spot = findSpot(letters, answer, random);
      if (!spot) continue;
      const word = { ...candidate, ...spot };
      cellsOf(word).forEach(({ r, c }, k) => ((letters[r] as string[])[c] = answer[k] as string));
      words.push(word);
    }
    if (!best || words.length > best.words.length) best = { letters, words };
    if (words.length >= count) break;
  }

  const { letters, words } = best ?? { letters: [], words: [] };
  for (const row of letters) row.forEach((ch, c) => (row[c] = ch || ([...filler][Math.floor(random() * [...filler].length)] as string)));
  return { size, letters, words: words.sort((a, b) => answerOf(a).localeCompare(answerOf(b))) };
}

/** A random place the word fits (empty cells, or the same letter already there), preferring a little overlap. */
function findSpot(letters: string[][], text: string, random: Random): { start: Cell; step: Cell } | null {
  const size = letters.length;
  const options: { start: Cell; step: Cell; overlap: number }[] = [];
  for (const step of STEPS) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const endR = r + step.r * (text.length - 1);
        const endC = c + step.c * (text.length - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
        let overlap = 0;
        let ok = true;
        for (let k = 0; k < text.length && ok; k++) {
          const there = letters[r + step.r * k]?.[c + step.c * k];
          if (there) {
            ok = there === text[k];
            overlap++;
          }
        }
        if (ok && overlap < text.length) options.push({ start: { r, c }, step, overlap });
      }
    }
  }
  if (!options.length) return null;
  const sharing = shuffle(options, random).sort((a, b) => Math.min(b.overlap, 1) - Math.min(a.overlap, 1));
  const pick = random() < 0.35 ? sharing[0] : sharing[Math.floor(random() * sharing.length)];
  return pick ? { start: pick.start, step: pick.step } : null;
}

/** The not-yet-found word lying exactly on these cells, read either way. */
export function wordOnLine(puzzle: Puzzle, line: Cell[] | null, found: ReadonlySet<string>): HiddenWord | undefined {
  if (!line || line.length < 2) return undefined;
  const read = line.map(({ r, c }) => puzzle.letters[r]?.[c] ?? '').join('');
  const backwards = [...read].reverse().join('');
  return puzzle.words.find(
    (w) =>
      !found.has(w.entry.text) &&
      (answerOf(w) === read || answerOf(w) === backwards) &&
      cellsOf(w).every((cell) => line.some((l) => sameCell(l, cell))),
  );
}
