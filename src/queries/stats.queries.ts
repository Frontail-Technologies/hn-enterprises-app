import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

import { statsApi } from "@/services/mobileStats";
import { queryKeys } from "./keys";

export function useSupervisorStatsQuery(projectId?: string) {
  const query = useQuery({
    queryKey: queryKeys.stats.summaryFor(projectId),
    queryFn: () => statsApi.getSummary(projectId),
  });

  // React Native never fires a "window focus" event (refetchOnWindowFocus is
  // a no-op here), and this query's screens are tabs that typically stay
  // mounted when the user navigates away and back - so without this, editing
  // a customer's billing/completion flags elsewhere and returning to Stats
  // just shows the last cached counts until the 30s staleTime happens to
  // line up with some other refetch trigger. Refetch explicitly whenever a
  // screen using this hook regains navigation focus instead.
  useFocusEffect(
    useCallback(() => {
      void query.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query.refetch]),
  );

  return query;
}

const STAT_DETAILS_PAGE_SIZE = 50;

export function useSupervisorStatDetailsQuery(type: string | undefined, projectId?: string) {
  const query = useInfiniteQuery({
    queryKey: queryKeys.stats.detailsInfinite(type ?? "", projectId),
    queryFn: ({ pageParam }) =>
      statsApi.getDetailsPage(type as string, { page: pageParam, limit: STAT_DETAILS_PAGE_SIZE, projectId }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages ? lastPage.pagination.page + 1 : undefined,
    enabled: Boolean(type),
  });

  // Same gap as useSupervisorStatsQuery above - this screen's data can go
  // stale while the user is off editing the customer that would move it in
  // or out of this list, with nothing to trigger a refetch on return.
  useFocusEffect(
    useCallback(() => {
      if (type) void query.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [type, query.refetch]),
  );

  return query;
}
