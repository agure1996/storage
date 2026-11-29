import { useCallback } from 'react';
import type { Schemas } from '@/shared/api/client';
import { useAnswerWord } from '../api/mutations';
import { bareWord, withArticle } from '../model/bankWord';
import { slug } from '../model/slug';

/**
 * Answers a word from the word bank (from practice or a game) on your own word list: the word you already track
 * if there is one, otherwise a new word "het boek" that the server creates on this first answer.
 */
export function useAnswerBankWord(words: Schemas['Word'][]) {
  const answerWord = useAnswerWord();
  const { mutateAsync } = answerWord;
  const answer = useCallback(
    (entry: Schemas['WordBankEntry'], correct: boolean) => {
      const tracked = words.find((w) => bareWord(w.text) === entry.text);
      if (tracked) return mutateAsync({ id: tracked.id, correct });
      const text = withArticle(entry);
      return mutateAsync({ id: slug(text), correct, text, translation: entry.translation });
    },
    [words, mutateAsync],
  );
  return { answer, isError: answerWord.isError };
}
