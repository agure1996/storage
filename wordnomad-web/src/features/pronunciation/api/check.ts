import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { usePairPath } from '@/features/language';
import { api, unwrap, type Schemas } from '@/shared/api/client';

export type SentenceCheck = Schemas['SentenceCheck'];

export interface CheckRequest {
  text: string;
  model: string;
  /** The dialect to accept (e.g. ar-EG); left out: the language's default one. */
  dialect?: string;
}

/** The same key the Gesprek page uses for this month's Claude spending. */
const usageKey = ['claude', 'usage'] as const;

/**
 * Asks the server to check a text. The browser sends only the text: the server builds the prompt, cleans the text
 * and Claude's answer, and limits how often it can be called.
 *
 * Answers are kept for the session per text, model and dialect, so playing the same sentence again doesn't call
 * Claude (or cost anything) again. A failed check isn't kept, so trying again really asks again.
 */
export function useSentenceCheckRequest() {
  const queryClient = useQueryClient();
  const { path } = usePairPath();
  return useCallback(
    async ({ text, model, dialect }: CheckRequest): Promise<SentenceCheck> => {
      try {
        return await queryClient.fetchQuery({
          queryKey: ['sentence-check', path.source, path.target, dialect ?? '', model, text.trim()],
          queryFn: () =>
            unwrap(
              api.POST('/api/pairs/{source}/{target}/sentence-checks', {
                params: { path },
                body: { text, model, ...(dialect ? { dialect } : {}) },
              }),
            ),
          staleTime: Infinity,
          gcTime: 60 * 60 * 1000,
          retry: false,
        });
      } finally {
        void queryClient.invalidateQueries({ queryKey: usageKey });
      }
    },
    [queryClient, path],
  );
}
