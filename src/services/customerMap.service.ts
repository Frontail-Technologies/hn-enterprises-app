import { apiRequest } from "./apiClient";

/** A customer with a saved location and the stages they have completed. */
export type CustomerMapPoint = {
  id: string;
  name: string;
  bpNo: string;
  projectId: string | null;
  projectName: string;
  lat: number;
  lng: number;
  done: string[];
};

/** Work stages in work order (same keys / names as the admin map and dashboard). */
export const MAP_STAGES: { key: string; label: string }[] = [
  { key: "survey-done", label: "Survey" },
  { key: "gi-done", label: "GI" },
  { key: "gc-done", label: "GC" },
  { key: "laying-done", label: "Laying" },
  { key: "flushing-testing-done", label: "Flushing / Testing" },
  { key: "valve-chamber-done", label: "Valve Chamber" },
  { key: "pre-commissioning-done", label: "Pre Commissioning" },
  { key: "commissioning", label: "Commissioning" },
  { key: "conversion-done", label: "Conversion" },
  { key: "connection-done", label: "Connection" },
  { key: "pole-marker-done", label: "Pole Marker" },
  { key: "route-marker-done", label: "Route Marker" },
  { key: "site-expenses-done", label: "Site Expenses" },
  { key: "jmr-done", label: "JMR" },
  { key: "gi-bill-done", label: "GI Bill" },
  { key: "gc-bill-done", label: "GC Bill" },
  { key: "conversion-bill-done", label: "Conversion Bill" },
];

export const customerMapApi = {
  /** Only the user's projects (the server scopes supervisors / managers). */
  list(): Promise<CustomerMapPoint[]> {
    return apiRequest<CustomerMapPoint[]>("/dashboard/customer-map");
  },
};
