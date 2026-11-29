import { useCallback, useMemo, useRef, useState } from 'react';
import { useGridText, useMainForm } from '@/features/language';
import { bareWord, useAnswerBankWord, type LearnedWord } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { boardReducer, currentWord, lockedCells, newBoard, type Board, type BoardAction } from '../model/board';
import { crosswordWords, generateCrossword, wordKey } from '../model/crossword';

interface Input {
  wordBank: Schemas['WordBankEntry'][];
  sentences: Schemas['ExampleSentence'][];
  words: Schemas['Word'][];
  targetLanguage: string;
}

/**
 * One crossword game. The rules live in boardReducer (pure, tested on its own); this hook adds what touches the
 * outside world: a solved word is saved on your word list (right if you did it yourself, wrong if you used a hint,
 * so it comes back sooner), and "hear it" reads the word aloud. For Arabic the grid holds your main form (Khaleeji or
 * MSA) without vowel marks (see useGridText), and the grid reads right to left.
 */
export function useCrossword({ wordBank, sentences, words, targetLanguage }: Input) {
  const { answer, isError: saveFailed } = useAnswerBankWord(words);
  const { gridText, gridLetter, rtl } = useGridText();
  const forms = useMainForm();
  const candidates = useMemo(() => crosswordWords(wordBank, sentences, targetLanguage, gridText), [wordBank, sentences, targetLanguage, gridText]);
  const sentenceFor = useMemo(() => new Map(sentences.map((s) => [s.word, s])), [sentences]);

  const build = useCallback(
    () => newBoard(generateCrossword({ candidates, mine: new Set(words.map((w) => bareWord(w.text))), gridText })),
    [candidates, words, gridText],
  );
  const [board, setBoard] = useState<Board>(build);
  // The newest board, for events that fire before React re-renders (a mousedown and the focus it causes).
  const latest = useRef(board);
  // Bumped by anything the player does, so the grid knows to move keyboard focus (and not on first load).
  const [moves, setMoves] = useState(0);

  const dispatch = useCallback(
    (action: BoardAction) => {
      const before = latest.current;
      const next = boardReducer(before, action);
      latest.current = next;
      setBoard(next);
      setMoves((m) => m + 1);
      for (const key of next.solved.filter((k) => !before.solved.includes(k))) {
        const word = next.puzzle.words.find((w) => wordKey(w) === key);
        if (word) void answer(word.entry, !next.hinted.includes(key));
      }
      if (action.type === 'hintHear') {
        const word = currentWord(before);
        if (word) void forms.say(word.entry, { rate: 0.8 });
      }
    },
    [answer, forms],
  );

  const restart = useCallback(() => {
    const fresh = build();
    latest.current = fresh;
    setBoard(fresh);
    setMoves(0);
  }, [build]);

  const solvedWords: LearnedWord[] = useMemo(
    () =>
      board.solved.flatMap((key) => {
        const word = board.puzzle.words.find((w) => wordKey(w) === key);
        return word ? [{ entry: word.entry, sentence: sentenceFor.get(word.entry.text), hinted: board.hinted.includes(key) }] : [];
      }),
    [board, sentenceFor],
  );

  return {
    board,
    current: currentWord(board),
    locked: useMemo(() => lockedCells(board), [board]),
    solvedWords,
    moves,
    dispatch,
    restart,
    saveFailed,
    /** The puzzle reads right to left (Arabic). */
    rtl,
    /** A key or typed character as a grid letter, or null when it isn't one. */
    gridLetter,
  };
}

export type CrosswordGame = ReturnType<typeof useCrossword>;
