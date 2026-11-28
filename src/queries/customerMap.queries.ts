import { useQuery } from "@tanstack/react-query";

import { customerMapApi } from "@/services/customerMap.service";
import { queryKeys } from "./keys";

export function useCustomerMapQuery() {
  return useQuery({
    queryKey: queryKeys.customerMap,
    queryFn: () => customerMapApi.list(),
  });
}
