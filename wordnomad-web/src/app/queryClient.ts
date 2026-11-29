import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/errors';

/**
 * One retry for a server or network hiccup, none when the server answered "no" (4xx): a 404 means the content is not
 * written for this pair (e.g. no listening drills for Arabic yet), and asking again only makes the page wait.
 */
export function retryOnce(failures: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
  return failures < 1;
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // Progress changes while you practise in other tabs: refetch when the window regains focus.
      queries: { staleTime: 30_000, retry: retryOnce, refetchOnWindowFocus: true },
    },
  });
}
