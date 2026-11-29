import { useCallback, useRef, useState } from 'react';
import { DEFAULT_MODEL, isClaudeModel, problemOf, type ClaudeModel, type ClaudeProblem } from '@/features/conversation';
import { readLocal, writeLocal } from '@/shared/lib/storage';
import { useSentenceCheckRequest, type SentenceCheck } from '../api/check';
import { wordsOf } from '../model/text';

const MODEL_KEY = 'wordnomad.pronunciation.model';

export type CheckState =
  | { status: 'idle' }
  /** One word only: nothing to correct in context; the dictionary on the page has single words. */
  | { status: 'short' }
  | { status: 'checking'; text: string }
  | { status: 'done'; text: string; result: SentenceCheck }
  | { status: 'failed'; text: string; problem: ClaudeProblem };

/** A check needs at least two words: a single word has no grammar to correct. */
export function worthChecking(text: string): boolean {
  return wordsOf(text).length >= 2;
}

/**
 * The sentence check on the pronunciation page: which model checks (remembered in this browser), and the state of
 * the latest check. Only the latest one counts: typing or starting another check drops an older answer.
 *
 * @param dialect the dialect to accept, e.g. "ar-EG", or null
 */
export function useSentenceCheck(dialect: string | null) {
  const request = useSentenceCheckRequest();
  const [model, setModelState] = useState<ClaudeModel>(() => {
    const saved = readLocal(MODEL_KEY);
    return isClaudeModel(saved) ? saved : DEFAULT_MODEL;
  });
  const [state, setState] = useState<CheckState>({ status: 'idle' });
  const latest = useRef(0);

  const clear = useCallback(() => {
    latest.current++;
    setState({ status: 'idle' });
  }, []);

  const run = useCallback(
    async (text: string) => {
      const mine = ++latest.current;
      if (!worthChecking(text)) {
        setState({ status: 'short' });
        return;
      }
      setState({ status: 'checking', text });
      try {
        const result = await request({
          text,
          model,
          ...(dialect ? { dialect } : {}),
        });
        if (latest.current === mine) setState({ status: 'done', text, result });
      } catch (error) {
        if (latest.current === mine) setState({ status: 'failed', text, problem: problemOf(error) });
      }
    },
    [request, model, dialect],
  );

  const setModel = useCallback(
    (value: ClaudeModel) => {
      writeLocal(MODEL_KEY, value);
      setModelState(value);
      clear();
    },
    [clear],
  );

  return { model, setModel, state, run, clear };
}

export type SentenceCheckSession = ReturnType<typeof useSentenceCheck>;
