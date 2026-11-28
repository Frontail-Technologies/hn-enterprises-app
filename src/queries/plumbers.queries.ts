import { useQuery } from "@tanstack/react-query";
import { plumbersApi, type PlumberCategory } from "@/services/plumbers.service";
import { queryKeys } from "./keys";

export function usePlumbersOptionsQuery(params: { projectId?: string; category?: PlumberCategory } = {}, options: { enabled?: boolean } = {}) {
  const hasParams = Boolean(params.projectId || params.category);
  return useQuery({
    queryKey: hasParams ? [...queryKeys.plumbers.options, params] : queryKeys.plumbers.options,
    queryFn: () => plumbersApi.listOptions(params),
    enabled: options.enabled ?? true,
  });
}
