import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { readLocal, writeLocal } from '@/shared/lib/storage';
import { useAnswerWord } from '../api/mutations';
import { buildDeck, type ReviewCard } from '../model/reviewDeck';
import { slug } from '../model/slug';

export type ReviewMode = 'read' | 'type';

/** Where the round stands. Kept in this browser so a half-done round survives a reload (it's a convenience, not progress). */
interface RoundState {
  /** Which pair and day this round belongs to: a round from yesterday or another language is not reused. */
  owner: string;
  day: string;
  cards: ReviewCard[];
  index: number;
  right: number;
  /** Read mode: the meaning is showing. */
  revealed: boolean;
  /** Type mode: what was typed, once checked ("" = gave up); null while still typing. */
  typed: string | null;
}

/** A card as shown: its target-language text and its meaning, plus the word bank's script help when it has the word. */
export interface ShownCard {
  card: ReviewCard;
  text: string;
  translation: string;
  transliteration?: string | null;
  /** The dialect form (Khaleeji for Arabic), also accepted as a typed answer. */
  dialect?: string | null;
  dialectTransliteration?: string | null;
}

const MODE_KEY = 'wordnomad.review.mode';

function today(now: Date) {
  return now.toISOString().slice(0, 10);
}

function load(key: string): RoundState | null {
  try {
    return JSON.parse(readLocal(key) ?? 'null') as RoundState | null;
  } catch {
    return null;
  }
}

/**
 * Today's review round: ten cards, answered one by one, in "read" (Dutch → English, self-marked) or
 * "type" (English → Dutch, marked for you) mode. Every answer is saved on the server straight away.
 */
export function useReviewRound(words: Schemas['Word'][] | undefined, wordBank: Schemas['WordBankEntry'][] | undefined, now = new Date()) {
  const { pair } = useLanguage();
  const storageKey = `wordnomad.review.${pair.source}>${pair.target}`;
  const day = today(now);
  const answerWord = useAnswerWord();

  const [mode, setModeState] = useState<ReviewMode>(() => (readLocal(MODE_KEY) === 'type' ? 'type' : 'read'));
  // The round you are in, once you have started it (answered, revealed or typed something).
  const [started, setStarted] = useState<RoundState | null>(() => load(storageKey));

  // Until then, the round is simply worked out from your words and the word bank.
  const fresh = useMemo<RoundState | null>(
    () => (words && wordBank ? { owner: storageKey, day, cards: buildDeck({ words, wordBank, targetLanguage: pair.target }), index: 0, right: 0, revealed: false, typed: null } : null),
    [words, wordBank, storageKey, day, pair.target],
  );
  const round = started && started.owner === storageKey && started.day === day && started.cards.length > 0 ? started : fresh;
  const update = useCallback((change: Partial<RoundState>) => setStarted(round ? { ...round, ...change } : null), [round]);

  useEffect(() => {
    if (started) {
      writeLocal(storageKey, JSON.stringify(started));
    }
  }, [started, storageKey]);

  const setMode = useCallback(
    (next: ReviewMode) => {
      writeLocal(MODE_KEY, next);
      setModeState(next);
      update({ revealed: false, typed: null });
    },
    [update],
  );

  const card = round?.cards[round.index];
  const shown: ShownCard | null = (() => {
    if (!card) return null;
    const base =
      card.kind === 'new'
        ? { card, text: card.text, translation: card.translation }
        : (() => {
            const word = words?.find((w) => w.id === card.wordId);
            return { card, text: word?.text ?? card.wordId, translation: word?.translation ?? '' };
          })();
    const entry = wordBank?.find((e) => e.text === base.text);
    return entry ? { ...base, transliteration: entry.transliteration, dialect: entry.dialect, dialectTransliteration: entry.dialectTransliteration } : base;
  })();

  /** Saves the answer for the current card on the server, then moves to the next card. */
  const answer = useCallback(
    async (correct: boolean) => {
      if (!round || !shown) return;
      const { card: current } = shown;
      if (current.kind === 'new') {
        await answerWord.mutateAsync({ id: slug(current.text), correct, text: current.text, translation: current.translation });
      } else {
        await answerWord.mutateAsync({ id: current.wordId, correct });
      }
      update({ index: round.index + 1, right: round.right + (correct ? 1 : 0), revealed: false, typed: null });
    },
    [round, shown, answerWord, update],
  );

  return {
    mode,
    setMode,
    ready: round !== null,
    total: round?.cards.length ?? 0,
    index: round?.index ?? 0,
    right: round?.right ?? 0,
    done: round !== null && round.index >= round.cards.length,
    shown,
    revealed: round?.revealed ?? false,
    typed: round?.typed ?? null,
    reveal: () => update({ revealed: true }),
    submitTyped: (text: string) => update({ typed: text }),
    answer,
    saving: answerWord.isPending,
    saveFailed: answerWord.isError,
    again: () => fresh && setStarted({ ...fresh, cards: words && wordBank ? buildDeck({ words, wordBank, targetLanguage: pair.target }) : fresh.cards }),
  };
}

export type ReviewRound = ReturnType<typeof useReviewRound>;
