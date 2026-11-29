import { useQuery } from '@tanstack/react-query';
import { usePairPath } from '@/features/language';
import { api, unwrap } from '@/shared/api/client';

/** Your level and what the next milestone needs, for the current pair. */
export function useProgress() {
  const { path, key } = usePairPath();
  return useQuery({ queryKey: ['progress', ...key], queryFn: () => unwrap(api.GET('/api/pairs/{source}/{target}/progress', { params: { path } })) });
}

/** Every answer from the last {@code days} days: the rhythm (streak, answers today) is computed from these. */
export function useRecentAttempts(days = 14) {
  const { path, key } = usePairPath();
  return useQuery({
    queryKey: ['attempts', ...key, days],
    queryFn: () => unwrap(api.GET('/api/pairs/{source}/{target}/attempts', { params: { path, query: { days } } })),
  });
}
