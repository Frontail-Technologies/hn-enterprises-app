import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { planningApi, type PlanningListParams } from "@/services/planning.service";
import { queryKeys } from "./keys";

export function useProjectPlansQuery(params: PlanningListParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.planning.plans(params),
    queryFn: () => planningApi.listPlans(params),
    enabled: options.enabled ?? Boolean(params.projectId),
  });
}

export function useProjectDprsQuery(params: PlanningListParams, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.planning.dprs(params),
    queryFn: () => planningApi.listDprs(params),
    enabled: options.enabled ?? Boolean(params.projectId),
  });
}

/** What a saved plan / DPR makes stale (planning lists, activity feed, stats). */
export const planningInvalidationKeys = () => [queryKeys.planning.all, queryKeys.activity.all, queryKeys.stats.all];

export function useUpsertProjectPlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: planningApi.upsertPlan,
    onSuccess: () => planningInvalidationKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey })),
  });
}

export function useUpsertProjectDprMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: planningApi.upsertDpr,
    onSuccess: () => planningInvalidationKeys().forEach((queryKey) => queryClient.invalidateQueries({ queryKey })),
  });
}
