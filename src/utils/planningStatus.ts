import type { BackendDprRecord, BackendSitePlan } from "@/services/planning.service";

export type PlanningMode = "work" | "dpr";

/** What a customer's row shows for the day, and what the status chips filter on. */
export type CustomerDayStatus = "not_planned" | "submitted" | "approved" | "sent_back" | "not_reported" | "reported";

export type StatusFilter = "all" | CustomerDayStatus;

export const STATUS_FILTERS: Record<PlanningMode, { key: StatusFilter; label: string }[]> = {
  work: [
    { key: "all", label: "All" },
    { key: "not_planned", label: "Not planned" },
    { key: "submitted", label: "Submitted" },
    { key: "sent_back", label: "Sent back" },
    { key: "approved", label: "Approved" },
  ],
  dpr: [
    { key: "all", label: "All" },
    { key: "not_reported", label: "Not reported" },
    { key: "reported", label: "Reported" },
  ],
};

export const STATUS_LABEL: Record<CustomerDayStatus, string> = {
  not_planned: "Not planned",
  submitted: "Submitted",
  approved: "Approved",
  sent_back: "Sent back",
  not_reported: "Not reported",
  reported: "Reported",
};

export function customerDayStatus(mode: PlanningMode, plan?: BackendSitePlan, dpr?: BackendDprRecord): CustomerDayStatus {
  if (mode === "dpr") return dpr ? "reported" : "not_reported";
  if (!plan) return "not_planned";
  // Older servers send no status: a saved plan counts as submitted.
  return plan.status ?? "submitted";
}

/** A status filter only makes sense in its own mode; switching tabs falls back to All. */
export function filterForMode(mode: PlanningMode, filter: StatusFilter): StatusFilter {
  return STATUS_FILTERS[mode].some((item) => item.key === filter) ? filter : "all";
}
