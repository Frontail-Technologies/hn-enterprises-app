import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  planningApi,
  type BackendDprRecord,
  type BackendSitePlan,
  type DprStatus,
  type DprTaskPayload,
  type PlanningEvidenceFile,
  type PlanTaskPayload,
} from "@/services/planning.service";
import { queryKeys } from "./keys";
import { nextPageParam } from "./pagination";

type PlanningParams = {
  projectId?: string;
  siteId?: string;
  supervisorId?: string;
  customerId?: string;
  date?: string;
};

export function useSitePlansQuery(params: PlanningParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.planning.sitePlans(params),
    queryFn: () => planningApi.listSitePlans(params),
    enabled: options.enabled ?? true,
  });
}

export function useDprRecordsQuery(params: PlanningParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.planning.dprRecords(params),
    queryFn: () => planningApi.listDprRecords(params),
    enabled: options.enabled ?? true,
  });
}

export function useWorkPlanningOverviewQuery(date: string) {
  return useQuery({
    queryKey: queryKeys.planning.workOverview(date),
    queryFn: () => planningApi.getWorkPlanningOverview(date),
  });
}

export function useDprOverviewQuery(date: string) {
  return useQuery({
    queryKey: queryKeys.planning.dprOverview(date),
    queryFn: () => planningApi.getDprOverview(date),
  });
}

export function useProjectOverviewQuery(date: string, mode: "work" | "dpr") {
  return useQuery({
    queryKey: queryKeys.planning.projectOverview(date, mode),
    queryFn: () => planningApi.getProjectOverview(date, mode),
  });
}

export function useProjectCustomersQuery(projectId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.planning.projectCustomers(projectId),
    queryFn: () => planningApi.listProjectCustomers(projectId),
    enabled: options.enabled ?? Boolean(projectId),
    // A project can have 1000+ customers; the list rarely changes during a day.
    staleTime: 5 * 60 * 1000,
  });
}

export function useSiteCustomersQuery(siteId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.planning.siteCustomers(siteId),
    queryFn: () => planningApi.listSiteCustomers(siteId),
    enabled: options.enabled ?? Boolean(siteId),
  });
}

export function sitePlanInvalidationKeys(record: BackendSitePlan) {
  return [
    queryKeys.planning.all,
    queryKeys.activity.all,
    queryKeys.stats.all,
    queryKeys.projects.sites(record.projectId),
  ];
}

export function useUpsertSitePlanMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: { customerId: string; projectId: string; siteId?: string | null; date: string; tasks: PlanTaskPayload[] }) =>
      planningApi.upsertSitePlan(body),
    onSuccess: (record: BackendSitePlan) => {
      sitePlanInvalidationKeys(record).forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
    },
  });
}

export function useUpsertDprRecordMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: {
      customerId: string;
      projectId: string;
      siteId?: string | null;
      date: string;
      status?: DprStatus;
      remarks?: string;
      tasks: DprTaskPayload[];
      evidence?: PlanningEvidenceFile[];
    }) => planningApi.upsertDprRecord(body),
    onSuccess: (record: BackendDprRecord) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.planning.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.activity.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.stats.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.projects.sites(record.projectId) });
    },
  });
}

const PLANNING_PAGE_SIZE = 40;

/** Paged DPR / Planning customers with their status for the day (server filters and counts). */
export function usePlanningCustomersInfiniteQuery(params: {
  date: string;
  mode: "work" | "dpr";
  projectId: string;
  status: string;
  search: string;
}) {
  return useInfiniteQuery({
    queryKey: queryKeys.planning.customers(params),
    queryFn: ({ pageParam }) => planningApi.listCustomersPage({ ...params, page: pageParam, limit: PLANNING_PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => nextPageParam(lastPage.pagination),
    placeholderData: keepPreviousData,
  });
}
