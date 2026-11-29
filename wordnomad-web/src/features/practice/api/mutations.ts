import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePairPath } from '@/features/language';
import { api, unwrap, type Schemas } from '@/shared/api/client';

/** Saves one exercise answer. Your level's skill requirements are worked out from these. */
export function useRecordAttempt() {
  const queryClient = useQueryClient();
  const { path, key } = usePairPath();
  return useMutation({
    mutationFn: (attempt: Schemas['RecordAttemptRequest']) => unwrap(api.POST('/api/pairs/{source}/{target}/attempts', { params: { path }, body: attempt })),
    onSuccess: () =>
      Promise.all([queryClient.invalidateQueries({ queryKey: ['attempts', ...key] }), queryClient.invalidateQueries({ queryKey: ['progress', ...key] })]),
  });
}
