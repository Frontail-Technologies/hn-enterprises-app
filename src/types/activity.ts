export type ActivityDateFilter = "All" | "Today" | "Last 7 Days";

/** Mirrors the backend `activity_events.type` values surfaced to a supervisor. */
export type ActivityTypeFilter =
  | "All"
  | "Customer"
  | "Work"
  | "Survey"
  | "DPR"
  | "Expense"
  | "Complaint";

export type ActivityActor = {
  id: string;
  name: string;
  role: string | null;
};

export type ActivityCustomerRef = {
  id: string;
  name: string;
  trBpNumber: string | null;
};

export type ActivityProjectRef = {
  id: string;
  name: string | null;
};

/**
 * One normalized row from `GET /api/activity` - the backend already merged,
 * sorted, paginated and permission-scoped every source. The app only formats
 * and links; it never merges or re-filters.
 */
export type ActivityEntry = {
  id: string;
  type: string;
  action: string;
  title: string;
  description: string;
  actor: ActivityActor | null;
  onBehalfOf: { id: string; name: string | null } | null;
  customer: ActivityCustomerRef | null;
  project: ActivityProjectRef | null;
  entityType: string;
  entityId: string;
  occurredAt: string;
  metadata: Record<string, unknown> | null;
};
