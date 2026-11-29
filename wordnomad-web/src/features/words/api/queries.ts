import { useQuery } from '@tanstack/react-query';
import { usePairPath } from '@/features/language';
import { api, unwrap } from '@/shared/api/client';

/** Query keys of the words feature, in one place so mutations can refresh exactly what they changed. */
export const wordKeys = {
  all: (pair: readonly [string, string]) => ['words', ...pair] as const,
  stats: (pair: readonly [string, string]) => ['word-stats', ...pair] as const,
};

/** Your tracked words with today's (faded) score, weakest first. */
export function useWords() {
  const { path, key } = usePairPath();
  return useQuery({ queryKey: wordKeys.all(key), queryFn: () => unwrap(api.GET('/api/pairs/{source}/{target}/words', { params: { path } })) });
}

/** How many of your words are strong, OK, fading and lost. */
export function useWordStats() {
  const { path, key } = usePairPath();
  return useQuery({ queryKey: wordKeys.stats(key), queryFn: () => unwrap(api.GET('/api/pairs/{source}/{target}/words/stats', { params: { path } })) });
}
