import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { locksService, type LockableType } from "@/services/locks.service";

export const lockKey = (type: LockableType, id: string) => ["locks", type, id] as const;

export function useLockStatusQuery(type: LockableType, id: string, enabled = true) {
  return useQuery({
    queryKey: lockKey(type, id),
    queryFn: () => locksService.status(type, id),
    enabled: enabled && Boolean(id),
  });
}

export function useOpenLockMutation(type: LockableType, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (pin: string) => locksService.open(type, id, pin),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: lockKey(type, id) });
    },
  });
}
