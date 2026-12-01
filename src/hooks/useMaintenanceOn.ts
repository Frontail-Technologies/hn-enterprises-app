import { useSyncExternalStore } from "react";

import { getMaintenanceOn, subscribeMaintenanceOn } from "@/lib/maintenance";

/** True while the maintenance screen covers the app. */
export function useMaintenanceOn() {
  return useSyncExternalStore(subscribeMaintenanceOn, getMaintenanceOn, getMaintenanceOn);
}
