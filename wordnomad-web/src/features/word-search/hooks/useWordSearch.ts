import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGridText, useMainForm } from '@/features/language';
import { bareWord, useAnswerBankWord, withArticle } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { readLocal, writeLocal } from '@/shared/lib/storage';
import { buildPuzzle, hideableWords, lineBetween, sameCell, wordOnLine, type Cell, type HiddenWord, type Puzzle } from '../model/puzzle';

const HARD_KEY = 'wordnomad.wordSearch.hard';
const FLASH_MS = 2500;

/** What the line under the grid says. The page turns it into text (wordSearch.json → status). */
export type Status =
  | { kind: 'ready'; count: number }
  | { kind: 'tapLast' }
  | { kind: 'miss' }
  | { kind: 'found'; word: string; left: number }
  | { kind: 'done'; own: number; hinted: number }
  | { kind: 'hint'; word: HiddenWord };

interface Input {
  wordBank: Schemas['WordBankEntry'][];
  sentences: Schemas['ExampleSentence'][];
  words: Schemas['Word'][];
  /** The language being learnt (the grid letters and voice come from useGridText and useMainForm). */
  targetLanguage: string;
}

interface Game {
  puzzle: Puzzle;
  /** Found words, newest first. */
  found: string[];
  hinted: string[];
}

/**
 * One word-search game. Select a word by dragging from its first letter to its last, or by tapping the first and
 * then the last (keyboard: Enter on each). A found word is read aloud and saved on your word list: right if you
 * found it yourself, wrong if you needed a hint, so it comes back sooner.
 */
export function useWordSearch({ wordBank, sentences, words }: Input) {
  const { answer, isError: saveFailed } = useAnswerBankWord(words);
  // Arabic: the grid holds the main form (Khaleeji or MSA) without vowel marks, and reads right to left.
  const { gridText, rtl } = useGridText();
  const forms = useMainForm();
  const candidates = useMemo(() => hideableWords(wordBank, sentences, gridText), [wordBank, sentences, gridText]);
  const sentenceFor = useMemo(() => new Map(sentences.map((s) => [s.word, s])), [sentences]);

  const newGame = useCallback(
    (): Game => ({ puzzle: buildPuzzle({ candidates, mine: new Set(words.map((w) => bareWord(w.text))), gridText }), found: [], hinted: [] }),
    [candidates, words, gridText],
  );
  const [game, setGame] = useState(newGame);
  const [status, setStatus] = useState<Status>({ kind: 'ready', count: game.puzzle.words.length });
  const [start, setStart] = useState<Cell | null>(null);
  const [selection, setSelection] = useState<Cell[]>([]);
  const [flash, setFlash] = useState<Cell | null>(null);
  const [hard, setHardState] = useState(() => readLocal(HARD_KEY) === 'true');
  // Only read in event handlers: is the pointer held down right now?
  const dragging = useRef(false);

  useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(null), FLASH_MS);
    return () => clearTimeout(timer);
  }, [flash]);

  const found = useMemo(() => new Set(game.found), [game.found]);
  const hinted = useMemo(() => new Set(game.hinted), [game.hinted]);

  const finish = useCallback(
    (line: Cell[] | null) => {
      setStart(null);
      setSelection([]);
      const word = wordOnLine(game.puzzle, line, found);
      if (!word) {
        setStatus({ kind: 'miss' });
        return;
      }
      const text = word.entry.text;
      const nowFound = [text, ...game.found];
      setGame((g) => ({ ...g, found: [text, ...g.found] }));
      const left = game.puzzle.words.length - nowFound.length;
      const hintedCount = game.puzzle.words.filter((w) => hinted.has(w.entry.text)).length;
      setStatus(left ? { kind: 'found', word: forms.pick(word.entry).text, left } : { kind: 'done', own: nowFound.length - hintedCount, hinted: hintedCount });
      void forms.say({ ...word.entry, text: withArticle(word.entry) });
      void answer(word.entry, !hinted.has(text));
    },
    [game, found, hinted, forms, answer],
  );

  /** Pointer pressed on a cell: the second tap of tap-tap, or the start of a drag. */
  const press = useCallback(
    (cell: Cell) => {
      if (start && !dragging.current) {
        finish(lineBetween(start, cell));
        return;
      }
      dragging.current = true;
      setStart(cell);
      setSelection([cell]);
    },
    [start, finish],
  );

  /** Pointer moved over a cell while held: show the line so far. */
  const drag = useCallback(
    (cell: Cell) => {
      if (dragging.current && start) setSelection(lineBetween(start, cell) ?? [start]);
    },
    [start],
  );

  /** Pointer released: on the same cell it was a tap (wait for the last letter); elsewhere it ends the drag. */
  const release = useCallback(
    (cell: Cell | null) => {
      if (!dragging.current || !start) return;
      dragging.current = false;
      if (!cell || sameCell(cell, start)) {
        setStatus({ kind: 'tapLast' });
        return;
      }
      finish(lineBetween(start, cell));
    },
    [start, finish],
  );

  /** Keyboard: Enter or Space on a cell, first letter then last. */
  const choose = useCallback(
    (cell: Cell) => {
      if (start) {
        finish(lineBetween(start, cell));
        return;
      }
      setStart(cell);
      setSelection([cell]);
      setStatus({ kind: 'tapLast' });
    },
    [start, finish],
  );

  const hint = useCallback(() => {
    const left = game.puzzle.words.filter((w) => !found.has(w.entry.text));
    if (!left.length) return;
    // Ask again and you get the same word, so hints don't spread over the whole list.
    const word = left.find((w) => hinted.has(w.entry.text)) ?? left[Math.floor(Math.random() * left.length)];
    if (!word) return;
    setGame((g) => (g.hinted.includes(word.entry.text) ? g : { ...g, hinted: [...g.hinted, word.entry.text] }));
    setFlash(word.start);
    setStatus({ kind: 'hint', word });
  }, [game.puzzle.words, found, hinted]);

  const restart = useCallback(() => {
    const next = newGame();
    setGame(next);
    setStart(null);
    setSelection([]);
    setFlash(null);
    setStatus({ kind: 'ready', count: next.puzzle.words.length });
  }, [newGame]);

  const setHard = useCallback((value: boolean) => {
    writeLocal(HARD_KEY, String(value));
    setHardState(value);
  }, []);

  const foundWords = useMemo(
    () =>
      game.found.flatMap((text) => {
        const word = game.puzzle.words.find((w) => w.entry.text === text);
        return word ? [{ word, sentence: sentenceFor.get(text), hinted: hinted.has(text) }] : [];
      }),
    [game, sentenceFor, hinted],
  );

  return {
    puzzle: game.puzzle,
    found,
    hinted,
    foundWords,
    status,
    selection,
    start,
    flash,
    hard,
    setHard,
    press,
    drag,
    release,
    choose,
    hint,
    restart,
    saveFailed,
    /** The puzzle reads right to left (Arabic). */
    rtl,
  };
}

export type WordSearch = ReturnType<typeof useWordSearch>;
