import { useQuery } from "@tanstack/react-query";

import { customerMapApi } from "@/services/customerMap.service";
import { customersService } from "@/services/customers.service";
import { queryKeys } from "./keys";

/** How many customers the user can see in all: those without a location have no pin. */
export function useCustomerTotalQuery() {
  return useQuery({
    queryKey: [...queryKeys.customers.allLists, "total"],
    queryFn: async () => (await customersService.listPage({ page: 1, limit: 1 })).pagination.total,
  });
}

export function useCustomerMapQuery() {
  return useQuery({
    queryKey: queryKeys.customerMap,
    queryFn: () => customerMapApi.list(),
    // A location saved a moment ago (here or by someone else) shows as soon as the map opens.
    refetchOnMount: "always",
  });
}
