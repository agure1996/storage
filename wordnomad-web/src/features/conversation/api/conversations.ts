import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePairPath } from '@/features/language';
import { api, unwrap } from '@/shared/api/client';
import { isConversation, normalise, type Conversation } from '../model/conversation';

/** Your 40 most recent saved conversations in this pair, newest first (summaries only). */
export function useConversationHistory() {
  const { path, key } = usePairPath();
  return useQuery({
    queryKey: ['conversations', ...key],
    queryFn: () => unwrap(api.GET('/api/pairs/{source}/{target}/conversations', { params: { path } })),
  });
}

/** One saved conversation in full, to read back and replay. */
export function useSavedConversation(id: string | null) {
  const { path, key } = usePairPath();
  return useQuery({
    queryKey: ['conversations', ...key, id],
    enabled: id !== null,
    queryFn: async () => {
      const json = await unwrap(api.GET('/api/pairs/{source}/{target}/conversations/{id}', { params: { path: { ...path, id: id ?? '' } } }));
      if (!isConversation(json)) throw new Error('This saved conversation could not be read.');
      return normalise(json);
    },
  });
}

/** Creates or replaces a conversation on the server (called after every marked message and after the review). */
export function useSaveConversation() {
  const queryClient = useQueryClient();
  const { path, key } = usePairPath();
  return useMutation({
    mutationFn: (conversation: Conversation) =>
      unwrap(
        api.PUT('/api/pairs/{source}/{target}/conversations/{id}', {
          params: { path: { ...path, id: conversation.id } },
          body: { ...conversation },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['conversations', ...key], exact: true }),
  });
}
