import { apiRequest, apiRequestPaginated, type PaginationMeta } from "./apiClient";

export type SupervisorStatTone = "blue" | "orange" | "green" | "red";

export type SupervisorStatId =
  | "survey-done"
  | "conversion-done"
  | "gi-done"
  | "jmr-done"
  | "job-card-done"
  | "gc-done"
  | "site-expenses-done"
  | "laying"
  | "flushing-testing"
  | "valve-chamber"
  | "pre-commissioning"
  | "commissioning"
  | "dpr"
  | "planning"
  | "pole-marker"
  | "route-marker"
  | "complaint-customer"
  | "total-pbg-assignment"
  | "total-connection-done"
  | "total-connection-remark"
  | "needs-attention"
  | "total-conversion-done"
  | "customer-resolve";

export type SupervisorStat = {
  id: SupervisorStatId;
  label: string;
  value: string;
  suffix: string;
  tone: SupervisorStatTone;
};

export type SupervisorStatDetailRow = {
  id: string;
  customerId?: string;
  title: string;
  reference: string;
  address: string;
  status:
    | "Done"
    | "Pending"
    | "In Progress"
    | "Sent Back"
    | "Not Required"
    | "Not Started"
    | "On Hold"
    | "Planned"
    | "Delayed";
  updatedOn: string;
  helper: string;
};

/** Cards hidden for now: their ticks are no longer entered in the app (JMR / Billing Remarks and the milestones removed). */
// JMR and job card are set from the customer's Status tab again.
const HIDDEN_STATS = new Set<string>(["valve-chamber", "pole-marker", "route-marker"]);

export const statsApi = {
  /** All the user's projects, or just `projectId`. */
  async getSummary(projectId?: string): Promise<SupervisorStat[]> {
    const stats = await apiRequest<SupervisorStat[]>(
      projectId ? `/stats/summary?projectId=${encodeURIComponent(projectId)}` : "/stats/summary",
    );
    return stats.filter((stat) => !HIDDEN_STATS.has(stat.id));
  },

  async getDetailsPage(
    type: string,
    params: { page: number; limit: number; projectId?: string },
  ): Promise<{ rows: SupervisorStatDetailRow[]; pagination: PaginationMeta }> {
    const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit) });
    if (params.projectId) query.set("projectId", params.projectId);
    const { data, pagination } = await apiRequestPaginated<SupervisorStatDetailRow[]>(
      `/stats/${type}/details?${query.toString()}`,
    );
    const rows = data ?? [];
    return { rows, pagination: pagination ?? { page: params.page, limit: params.limit, total: rows.length, totalPages: 1 } };
  },
};
