import { useCallback, useState } from 'react';
import { useLanguage } from '@/features/language';
import { useRecordAttempt } from '@/features/practice';
import { readPairLocal, writePairLocal, type PairLike } from '@/shared/lib/storage';
import { heardCount, LEVELS, pickDialogue, resolveLevel, type Dialogue, type LevelChoice, type SeenDialogues } from '../model/dialoguePicker';

const LEVEL_KEY = 'wordnomad.listening.level';
const SEEN_KEY = 'wordnomad.listening.seen';
const CURRENT_KEY = 'wordnomad.listening.current';

// Level, heard dialogues and the open dialogue are kept per language pair: Arabic and Dutch have their own.
function readSeen(pair: PairLike): SeenDialogues {
  try {
    const parsed: unknown = JSON.parse(readPairLocal(SEEN_KEY, pair) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as SeenDialogues) : {};
  } catch {
    return {};
  }
}

function readChoice(pair: PairLike): LevelChoice {
  const saved = readPairLocal(LEVEL_KEY, pair);
  return saved === 'auto' || LEVELS.includes(saved as Dialogue['level']) ? (saved as LevelChoice) : 'auto';
}

/** The first dialogue to show: the one you had open if it still fits the level, otherwise a fresh pick. */
function firstDialogue(dialogues: Dialogue[], choice: LevelChoice, milestone: string | undefined, seen: SeenDialogues, pair: PairLike): Dialogue | null {
  const level = resolveLevel(choice, milestone);
  const open = dialogues.find((d) => d.id === readPairLocal(CURRENT_KEY, pair));
  return open && open.level === level ? open : pickDialogue(dialogues, level, seen, null);
}

/**
 * The listening session: which level, which dialogue, and your answers to its questions.
 * Each answer is saved to the server as a LISTENING attempt (it counts towards your level).
 * Which dialogues you have heard is remembered in this browser only, to offer new ones first.
 */
export function useListeningSession(dialogues: Dialogue[], milestone: string | undefined) {
  const { pair } = useLanguage();
  const [choice, setChoice] = useState<LevelChoice>(() => readChoice(pair));
  const [seen, setSeen] = useState<SeenDialogues>(() => readSeen(pair));
  const [chosen, setDialogue] = useState<Dialogue | null>(() => firstDialogue(dialogues, choice, milestone, seen, pair));
  // The open dialogue as the server sends it now: switching dialect (Khaleeji → Egyptian) refetches the dialogues with
  // the other forms, and the open one follows, keeping your answers. Only the id is held on to, never the old copy.
  const dialogue = (chosen && dialogues.find((d) => d.id === chosen.id)) ?? chosen;
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const recordAttempt = useRecordAttempt();

  const level = resolveLevel(choice, milestone);
  const finished = !!dialogue && dialogue.questions.length > 0 && Object.keys(answers).length === dialogue.questions.length;
  const right = dialogue ? dialogue.questions.filter((q, i) => answers[i] === q.answer).length : 0;

  const show = useCallback((next: Dialogue | null) => {
    setDialogue(next);
    setAnswers({});
    if (next) writePairLocal(CURRENT_KEY, pair, next.id);
  }, [pair]);

  const next = useCallback(() => show(pickDialogue(dialogues, level, seen, dialogue?.id ?? null)), [show, dialogues, level, seen, dialogue]);

  const chooseLevel = useCallback(
    (value: LevelChoice) => {
      writePairLocal(LEVEL_KEY, pair, value);
      setChoice(value);
      show(pickDialogue(dialogues, resolveLevel(value, milestone), seen, dialogue?.id ?? null));
    },
    [show, dialogues, milestone, seen, dialogue, pair],
  );

  const answer = useCallback(
    (question: number, option: number) => {
      if (!dialogue || answers[question] !== undefined) return;
      const nextAnswers = { ...answers, [question]: option };
      setAnswers(nextAnswers);
      recordAttempt.mutate({ mode: 'LISTENING', level: dialogue.level, correct: dialogue.questions[question]?.answer === option });
      if (Object.keys(nextAnswers).length === dialogue.questions.length) {
        const nextSeen = { ...seen, [dialogue.id]: Date.now() };
        writePairLocal(SEEN_KEY, pair, JSON.stringify(nextSeen));
        setSeen(nextSeen);
      }
    },
    [dialogue, answers, seen, recordAttempt, pair],
  );

  return {
    choice,
    level,
    chooseLevel,
    dialogue,
    answers,
    answer,
    finished,
    right,
    next,
    count: heardCount(dialogues, level, seen),
  };
}

export type ListeningSession = ReturnType<typeof useListeningSession>;
