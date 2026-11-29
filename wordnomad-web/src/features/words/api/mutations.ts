import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePairPath } from '@/features/language';
import { api, unwrap } from '@/shared/api/client';

interface Answer {
  id: string;
  correct: boolean;
  /** Needed the first time a word is answered, so the server can create it. */
  text?: string;
  translation?: string;
}

/** After a change to words, everything derived from them is out of date: the list, the counts, your level. */
function useRefreshWords() {
  const queryClient = useQueryClient();
  const { key } = usePairPath();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['words', ...key] }),
      queryClient.invalidateQueries({ queryKey: ['word-stats', ...key] }),
      queryClient.invalidateQueries({ queryKey: ['progress', ...key] }),
    ]);
}

/** Records a right or wrong answer for a word (creating it on its first answer). */
export function useAnswerWord() {
  const { path } = usePairPath();
  const refresh = useRefreshWords();
  return useMutation({
    mutationFn: ({ id, correct, text, translation }: Answer) =>
      unwrap(api.POST('/api/pairs/{source}/{target}/words/{id}/answers', { params: { path: { ...path, id } }, body: { correct, text, translation } })),
    onSuccess: refresh,
  });
}

/** Adds a word to practise (or corrects one you have). */
export function useAddWord() {
  const { path } = usePairPath();
  const refresh = useRefreshWords();
  return useMutation({
    mutationFn: ({ id, text, translation }: { id: string; text: string; translation?: string }) =>
      unwrap(api.PUT('/api/pairs/{source}/{target}/words/{id}', { params: { path: { ...path, id } }, body: { text, translation } })),
    onSuccess: refresh,
  });
}
