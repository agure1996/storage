import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePairPath } from '@/features/language';
import { api, unwrap, type Schemas } from '@/shared/api/client';

const usageKey = ['claude', 'usage'] as const;

/** This month's Claude spending on the server, and whether an API key is set there at all. */
export function useClaudeUsage() {
  return useQuery({ queryKey: usageKey, queryFn: () => unwrap(api.GET('/api/claude/usage')) });
}

/**
 * Gesprek's two Claude calls. The browser sends the scene and style ids, the level and the turns; the server builds
 * the prompt (the API key, and the prompt wording, stay on the server) and sends back Claude's answer to read here.
 * Spending changes with every call, so the usage is refreshed afterwards.
 */
export function useMarkMessage() {
  const queryClient = useQueryClient();
  const { path } = usePairPath();
  return useMutation({
    mutationFn: (body: Schemas['ConversationMarkRequest']) => unwrap(api.POST('/api/pairs/{source}/{target}/conversation-marks', { params: { path }, body })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: usageKey }),
  });
}

export function useReviewConversation() {
  const queryClient = useQueryClient();
  const { path } = usePairPath();
  return useMutation({
    mutationFn: (body: Schemas['ConversationReviewRequest']) => unwrap(api.POST('/api/pairs/{source}/{target}/conversation-reviews', { params: { path }, body })),
    onSettled: () => queryClient.invalidateQueries({ queryKey: usageKey }),
  });
}
