import { useCallback, useMemo, useState } from 'react';
import { bareWord, useAnswerBankWord } from '@/features/words';
import type { Schemas } from '@/shared/api/client';
import { readLocal, writeLocal } from '@/shared/lib/storage';
import { useRecordAttempt } from '../api/mutations';
import { buildPool, pickItem, RECENT_LIMIT, type PracticeLevel, type PracticeMode } from '../model/practiceItem';

const MODE_KEY = 'wordnomad.practice.mode';
const LEVEL_KEY = 'wordnomad.practice.level';
const MODES: PracticeMode[] = ['DICTATION', 'COMPREHENSION', 'SPEAKING'];

interface Input {
  wordBank: Schemas['WordBankEntry'][];
  sentences: Schemas['ExampleSentence'][];
  words: Schemas['Word'][];
}

/**
 * One practice session: the chosen mode and level (remembered in this browser), the current item, and the
 * running score. Every answer is saved twice on the server: as an attempt (counts toward your level) and on the
 * word itself (right +20, wrong comes back sooner), creating the word if you don't track it yet.
 */
export function usePracticeSession({ wordBank, sentences, words }: Input) {
  const recordAttempt = useRecordAttempt();
  const { answer: answerBankWord, isError: answerFailed } = useAnswerBankWord(words);
  const pool = useMemo(() => buildPool(wordBank, sentences), [wordBank, sentences]);
  const myWords = useMemo(() => new Set(words.map((w) => bareWord(w.text))), [words]);

  const [mode, setModeState] = useState<PracticeMode>(() => {
    const saved = readLocal(MODE_KEY) as PracticeMode | null;
    return saved && MODES.includes(saved) ? saved : 'DICTATION';
  });
  const [level, setLevelState] = useState<PracticeLevel>(() => (readLocal(LEVEL_KEY) === 'SENTENCES' ? 'SENTENCES' : 'WORDS'));
  const [stats, setStats] = useState({ right: 0, wrong: 0, streak: 0 });

  // The current item, the last few asked (so nothing repeats too soon), and a counter that changes with every
  // new item so screens can reset their own state (key={round}).
  const [current, setCurrent] = useState(() => {
    const first = pickItem({ pool, level, myWords, recent: [] });
    return { item: first, recent: first ? [first.entry.word.text] : [], round: 0 };
  });

  const next = useCallback(
    (forLevel: PracticeLevel = level) =>
      setCurrent((c) => {
        const item = pickItem({ pool, level: forLevel, myWords, recent: c.recent });
        return { item, recent: item ? [...c.recent, item.entry.word.text].slice(-RECENT_LIMIT) : c.recent, round: c.round + 1 };
      }),
    [pool, myWords, level],
  );
  const { item, round } = current;

  const setMode = useCallback(
    (value: PracticeMode) => {
      writeLocal(MODE_KEY, value);
      setModeState(value);
      next();
    },
    [next],
  );

  const setLevel = useCallback(
    (value: PracticeLevel) => {
      writeLocal(LEVEL_KEY, value);
      setLevelState(value);
      next(value);
    },
    [next],
  );

  /** Saves the answer, updates the score, and moves on. */
  const answer = useCallback(
    async (correct: boolean) => {
      if (!item) return;
      setStats((s) => (correct ? { right: s.right + 1, wrong: s.wrong, streak: s.streak + 1 } : { right: s.right, wrong: s.wrong + 1, streak: 0 }));
      next();
      await Promise.all([recordAttempt.mutateAsync({ mode, level, correct }), answerBankWord(item.entry.word, correct)]);
    },
    [item, next, recordAttempt, answerBankWord, mode, level],
  );

  return {
    mode,
    setMode,
    level,
    setLevel,
    item,
    round,
    stats,
    answer,
    skip: () => next(),
    saveFailed: recordAttempt.isError || answerFailed,
  };
}

export type PracticeSession = ReturnType<typeof usePracticeSession>;
