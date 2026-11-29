import { useQuery } from '@tanstack/react-query';
import { usePairPath, useTarget } from '@/features/language';
import { api, unwrap } from '@/shared/api/client';

/**
 * Course content for the current pair. It only changes with a new release, so it is never refetched in the
 * background (staleTime: Infinity); the server's ETag makes a fresh page load cheap too.
 */
const forever = { staleTime: Infinity, gcTime: Infinity, refetchOnWindowFocus: false } as const;

/**
 * The chosen dialect, for content whose `dialect` fields depend on it (word bank, sentences, dialogues): its locale
 * goes in the query and the cache key. Undefined for a language taught without one.
 */
function useDialectQuery() {
  const locale = useTarget().dialect?.locale;
  return { query: locale ? { dialect: locale } : undefined, key: locale ?? 'none' };
}

/**
 * While another dialect's forms load, keep showing the last ones of the same course, so the page doesn't drop back
 * to "loading" and lose where you are. Never across courses: another pair's words must not show, even for a moment.
 */
function sameCourseWhileLoading(key: readonly unknown[]) {
  return <T,>(previous: T | undefined, previousQuery: { queryKey: readonly unknown[] } | undefined): T | undefined =>
    previousQuery && previousQuery.queryKey.slice(0, -1).join('|') === key.slice(0, -1).join('|') ? previous : undefined;
}

export function useWordBank() {
  const { path, key } = usePairPath();
  const dialect = useDialectQuery();
  return useQuery({
    queryKey: ['content', 'word-bank', ...key, dialect.key],
    placeholderData: sameCourseWhileLoading(['content', 'word-bank', ...key, dialect.key]),
    queryFn: async () => (await unwrap(api.GET('/api/pairs/{source}/{target}/content/word-bank', { params: { path, query: dialect.query } }))).entries,
    ...forever,
  });
}

export function useExampleSentences() {
  const { path, key } = usePairPath();
  const dialect = useDialectQuery();
  return useQuery({
    queryKey: ['content', 'sentences', ...key, dialect.key],
    placeholderData: sameCourseWhileLoading(['content', 'sentences', ...key, dialect.key]),
    queryFn: async () => (await unwrap(api.GET('/api/pairs/{source}/{target}/content/sentences', { params: { path, query: dialect.query } }))).sentences,
    ...forever,
  });
}

export function useDialogues() {
  const { path, key } = usePairPath();
  const dialect = useDialectQuery();
  return useQuery({
    queryKey: ['content', 'dialogues', ...key, dialect.key],
    placeholderData: sameCourseWhileLoading(['content', 'dialogues', ...key, dialect.key]),
    queryFn: async () => (await unwrap(api.GET('/api/pairs/{source}/{target}/content/dialogues', { params: { path, query: dialect.query } }))).dialogues,
    ...forever,
  });
}

/** Phrases, verb tables and the vowel guide for the pronunciation page. */
export function usePronunciationGuide() {
  const { path, key } = usePairPath();
  return useQuery({
    queryKey: ['content', 'pronunciation', ...key],
    queryFn: () => unwrap(api.GET('/api/pairs/{source}/{target}/content/pronunciation', { params: { path } })),
    ...forever,
  });
}

/** Vowel pairs, numbers and word order: the drills beside the listening dialogues. */
export function useListeningDrills() {
  const { path, key } = usePairPath();
  return useQuery({
    queryKey: ['content', 'listening', ...key],
    queryFn: () => unwrap(api.GET('/api/pairs/{source}/{target}/content/listening', { params: { path } })),
    ...forever,
  });
}

/** Scenes and speaking styles for conversation practice. */
export function useConversationGuide() {
  const { path, key } = usePairPath();
  return useQuery({
    queryKey: ['content', 'conversation', ...key],
    queryFn: () => unwrap(api.GET('/api/pairs/{source}/{target}/content/conversation', { params: { path } })),
    ...forever,
  });
}
