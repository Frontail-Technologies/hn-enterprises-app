import { MutationCache, QueryCache, QueryClient, type QueryKey } from "@tanstack/react-query";

import { reportAccessLost } from "@/lib/accessErrors";
import { ApiError, isAccessError } from "@/services/apiClient";

function handleForbidden(error: unknown, failedKey?: QueryKey) {
  if (!(error instanceof ApiError) || error.status !== 403) return;
  if (!reportAccessLost(error)) return;
  // Refetch what is on screen so data from a project the user was removed
  // from disappears; skip the query that just failed (it would 403 again).
  void queryClient.invalidateQueries({
    refetchType: "active",
    predicate: (query) => !failedKey || JSON.stringify(query.queryKey) !== JSON.stringify(failedKey),
  });
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => handleForbidden(error, query.queryKey),
  }),
  mutationCache: new MutationCache({
    // Screens show their own message for a failed save; this only refreshes lists.
    onError: (error) => handleForbidden(error),
  }),
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      // 401/403/404 won't fix themselves: show the reason right away.
      retry: (failureCount, error) => !isAccessError(error) && failureCount < 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
