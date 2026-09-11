import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { activityApi } from "@/services/activity.service";
import { queryKeys } from "./keys";
import { nextPageParam } from "./pagination";

const ACTIVITY_PAGE_SIZE = 30;

/**
 * Full Recent Activity feed - real server pagination via GET /api/activity.
 * The backend applies project/role scoping; the app never client-filters
 * permissions. `type`/`from` are server params, not client filters.
 */
export function useActivityInfiniteQuery(params: { search?: string; type?: string; from?: string } = {}) {
  return useInfiniteQuery({
    queryKey: queryKeys.activity.infiniteList(params),
    queryFn: ({ pageParam }) =>
      activityApi.listPage({ page: pageParam, limit: ACTIVITY_PAGE_SIZE, ...params }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => nextPageParam(lastPage.pagination),
    placeholderData: keepPreviousData,
  });
}

/** Small, non-paginated slice for the Home "Recent Activity" widget. */
export function useRecentActivityQuery(limit = 4) {
  return useQuery({
    queryKey: queryKeys.activity.recent(limit),
    queryFn: () => activityApi.listPage({ page: 1, limit }),
    select: (result) => result.items,
  });
}
