import { useMemo, useState } from "react";

import { ACTIVITY_TYPE_FILTER_TO_BACKEND } from "@/services/activity.service";
import type { ActivityDateFilter, ActivityTypeFilter } from "@/types/activity";

function fromDateForFilter(filter: ActivityDateFilter): string | undefined {
  if (filter === "All") return undefined;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (filter === "Today") return startOfToday.toISOString();
  const sevenDaysAgo = new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000);
  return sevenDaysAgo.toISOString();
}

/**
 * Recent Activity filter state. Date/Type map to backend `from`/`type` query
 * params - the feed is filtered server-side, never in the client.
 */
export function useActivityListFilters() {
  const [dateFilter, setDateFilter] = useState<ActivityDateFilter>("All");
  const [typeFilter, setTypeFilter] = useState<ActivityTypeFilter>("All");
  const [dateSelectOpen, setDateSelectOpen] = useState(false);
  const [typeSelectOpen, setTypeSelectOpen] = useState(false);

  const serverParams = useMemo(
    () => ({
      from: fromDateForFilter(dateFilter),
      type: typeFilter === "All" ? undefined : ACTIVITY_TYPE_FILTER_TO_BACKEND[typeFilter],
    }),
    [dateFilter, typeFilter],
  );

  const hasFilter = dateFilter !== "All" || typeFilter !== "All";

  return {
    dateFilter,
    setDateFilter,
    typeFilter,
    setTypeFilter,
    dateSelectOpen,
    setDateSelectOpen,
    typeSelectOpen,
    setTypeSelectOpen,
    serverParams,
    hasFilter,
  };
}
