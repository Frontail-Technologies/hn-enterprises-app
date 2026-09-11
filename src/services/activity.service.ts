import { apiRequestPaginated, type PaginationMeta } from "./apiClient";
import type { ActivityEntry, ActivityTypeFilter } from "../types/activity";

/** Backend `type` value for each mobile Type-filter option. */
export const ACTIVITY_TYPE_FILTER_TO_BACKEND: Record<Exclude<ActivityTypeFilter, "All">, string> = {
  Customer: "customer",
  Work: "work_progress",
  Survey: "survey",
  DPR: "dpr",
  Expense: "expense",
  Complaint: "complaint",
};

type BackendActivityRow = {
  id: string;
  type: string;
  action: string;
  title: string;
  description: string;
  actor: { id: string; name: string; role: string | null } | null;
  onBehalfOf: { id: string; name: string | null } | null;
  customer: { id: string; name: string; trBpNumber: string | null } | null;
  project: { id: string; name: string | null } | null;
  entityType: string;
  entityId: string;
  occurredAt: string;
  metadata: Record<string, unknown> | null;
};

function mapActivityRow(row: BackendActivityRow): ActivityEntry {
  return {
    id: row.id,
    type: row.type,
    action: row.action,
    title: row.title,
    description: row.description ?? "",
    actor: row.actor,
    onBehalfOf: row.onBehalfOf,
    customer: row.customer,
    project: row.project,
    entityType: row.entityType,
    entityId: row.entityId ?? "",
    occurredAt: row.occurredAt,
    metadata: row.metadata ?? null,
  };
}

export type ActivityListParams = {
  page?: number;
  limit?: number;
  search?: string;
  type?: string;
  from?: string;
  to?: string;
};

export const activityApi = {
  async listPage(
    params: ActivityListParams = {},
  ): Promise<{ items: ActivityEntry[]; pagination: PaginationMeta }> {
    const query = new URLSearchParams();
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));
    if (params.search) query.set("search", params.search);
    if (params.type) query.set("type", params.type);
    if (params.from) query.set("from", params.from);
    if (params.to) query.set("to", params.to);

    const { data, pagination } = await apiRequestPaginated<BackendActivityRow[]>(
      `/activity?${query.toString()}`,
    );
    const items = (data ?? []).map(mapActivityRow);
    return {
      items,
      pagination:
        pagination ?? {
          page: params.page ?? 1,
          limit: params.limit ?? items.length,
          total: items.length,
          totalPages: 1,
        },
    };
  },
};
