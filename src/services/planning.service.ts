import { apiRequest, apiRequestPaginated, type PaginationMeta } from "./apiClient";

export type PlanningTaskId =
  | "survey"
  | "gi"
  | "gc"
  | "laying"
  | "valve"
  | "pre"
  | "conversion"
  | "jmr"
  | "testing"
  | "route"
  | "commissioning";

export type DprStatus = "draft" | "submitted" | "approved";

export type PlanTaskPayload = {
  id: PlanningTaskId;
  qty?: string;
  worker?: string;
  /** Set when the worker was picked from the project's plumbers / labour. */
  plumberId?: string;
};

export type DprTaskPayload = {
  id: PlanningTaskId;
  plannedQty?: string;
  completedQty?: string;
  worker?: string;
  plumberId?: string;
  delayReason?: string;
};

export type PlanningEvidenceFile = {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType?: string;
  capturedAt?: string;
};

/** Admin review of a plan: saving again re-submits a sent-back plan; approved is final. */
export type PlanStatus = "submitted" | "approved" | "sent_back";

export type BackendSitePlan = {
  id: string;
  status?: PlanStatus;
  reviewNote?: string | null;
  reviewedAt?: string | null;
  reviewedByName?: string | null;
  customerId: string;
  projectId: string;
  siteId: string | null;
  date: string;
  supervisorId: string;
  tasks: PlanTaskPayload[];
  supervisor: { id: string; name: string } | null;
  site: { id: string; name: string; address: string | null } | null;
  project: { id: string; name: string } | null;
  customer: { id: string; name: string; trBpNumber: string } | null;
};

export type PlanningOverviewStatus = "pending" | "partial" | "done";

export type SiteOverviewRow = {
  siteId: string;
  siteName: string;
  projectId: string;
  projectName: string;
  totalCustomers: number;
  completedCustomers: number;
  status: PlanningOverviewStatus;
};

/** One row per project the user is on (planning is per project now). */
export type ProjectOverviewRow = {
  projectId: string;
  projectName: string;
  totalCustomers: number;
  completedCustomers: number;
  status: PlanningOverviewStatus;
};

export type ProjectCustomerRow = {
  id: string;
  trBpNumber: string;
  customerName: string;
  projectId: string;
  siteId: string | null;
  siteName: string | null;
};

export type SiteCustomerRow = {
  id: string;
  trBpNumber: string;
  customerName: string;
  projectId: string;
  siteId: string;
};

export type BackendDprRecord = {
  id: string;
  customerId: string;
  projectId: string;
  siteId: string | null;
  date: string;
  supervisorId: string;
  status: DprStatus;
  remarks: string | null;
  tasks: DprTaskPayload[];
  evidence: PlanningEvidenceFile[] | null;
  submittedAt: string | null;
  supervisor: { id: string; name: string } | null;
  site: { id: string; name: string; address: string | null } | null;
  project: { id: string; name: string } | null;
  customer: { id: string; name: string; trBpNumber: string } | null;
};

export type PlanningCustomerStatus = "not_planned" | "submitted" | "approved" | "sent_back" | "not_reported" | "reported";

/** One row of the paged DPR / Planning customer list (status for the chosen day). */
export type PlanningCustomerRow = {
  id: string;
  trBpNumber: string;
  customerName: string;
  projectId: string;
  projectName: string;
  siteId: string | null;
  status: PlanningCustomerStatus;
};

export type PlanningCustomersPage = {
  items: PlanningCustomerRow[];
  pagination: PaginationMeta;
  /** Customers per status for the current project / search ("all" = total). */
  counts: Record<string, number>;
};

export const planningApi = {
  async listSitePlans(params: {
    siteId?: string;
    date?: string;
    supervisorId?: string;
    projectId?: string;
    customerId?: string;
  }): Promise<BackendSitePlan[]> {
    const query = new URLSearchParams();
    if (params.projectId) query.set("projectId", params.projectId);
    if (params.siteId) query.set("siteId", params.siteId);
    if (params.date) query.set("date", params.date);
    if (params.supervisorId) query.set("supervisorId", params.supervisorId);
    if (params.customerId) query.set("customerId", params.customerId);
    return apiRequest<BackendSitePlan[]>(`/planning/site-plans?${query.toString()}`);
  },

  async upsertSitePlan(body: {
    customerId: string;
    projectId: string;
    /** Optional: the server takes the customer's own site. */
    siteId?: string | null;
    date: string;
    tasks: PlanTaskPayload[];
  }): Promise<BackendSitePlan> {
    return apiRequest<BackendSitePlan>("/planning/site-plans", {
      method: "PUT",
      body: JSON.stringify({ ...body, siteId: body.siteId || undefined }),
    });
  },

  async listDprRecords(params: {
    siteId?: string;
    date?: string;
    supervisorId?: string;
    projectId?: string;
    customerId?: string;
  }): Promise<BackendDprRecord[]> {
    const query = new URLSearchParams();
    if (params.projectId) query.set("projectId", params.projectId);
    if (params.siteId) query.set("siteId", params.siteId);
    if (params.date) query.set("date", params.date);
    if (params.supervisorId) query.set("supervisorId", params.supervisorId);
    if (params.customerId) query.set("customerId", params.customerId);
    return apiRequest<BackendDprRecord[]>(`/planning/dpr-records?${query.toString()}`);
  },

  async upsertDprRecord(body: {
    customerId: string;
    projectId: string;
    siteId?: string | null;
    date: string;
    status?: DprStatus;
    remarks?: string;
    tasks: DprTaskPayload[];
    evidence?: PlanningEvidenceFile[];
  }): Promise<BackendDprRecord> {
    return apiRequest<BackendDprRecord>("/planning/dpr-records", {
      method: "PUT",
      body: JSON.stringify({ ...body, siteId: body.siteId || undefined }),
    });
  },

  async getWorkPlanningOverview(date: string): Promise<SiteOverviewRow[]> {
    return apiRequest<SiteOverviewRow[]>(`/planning/site-plans/overview?date=${encodeURIComponent(date)}`);
  },

  async getDprOverview(date: string): Promise<SiteOverviewRow[]> {
    return apiRequest<SiteOverviewRow[]>(`/planning/dpr-records/overview?date=${encodeURIComponent(date)}`);
  },

  async getProjectOverview(date: string, mode: "work" | "dpr"): Promise<ProjectOverviewRow[]> {
    return apiRequest<ProjectOverviewRow[]>(
      `/planning/project-overview?date=${encodeURIComponent(date)}&mode=${mode}`,
    );
  },

  async listProjectCustomers(projectId: string): Promise<ProjectCustomerRow[]> {
    return apiRequest<ProjectCustomerRow[]>(`/planning/project-customers?projectId=${encodeURIComponent(projectId)}`);
  },

  async listCustomersPage(params: {
    date: string;
    mode: "work" | "dpr";
    projectId?: string;
    status?: string;
    search?: string;
    page: number;
    limit: number;
  }): Promise<PlanningCustomersPage> {
    const query = new URLSearchParams({ date: params.date, mode: params.mode, page: String(params.page), limit: String(params.limit) });
    if (params.projectId) query.set("projectId", params.projectId);
    if (params.status && params.status !== "all") query.set("status", params.status);
    if (params.search?.trim()) query.set("search", params.search.trim());
    const { data, pagination, meta } = await apiRequestPaginated<PlanningCustomerRow[]>(`/planning/customers?${query.toString()}`);
    return {
      items: data ?? [],
      pagination: pagination ?? { page: params.page, limit: params.limit, total: (data ?? []).length, totalPages: 1 },
      counts: (meta?.counts as Record<string, number> | undefined) ?? {},
    };
  },

  async listSiteCustomers(siteId: string): Promise<SiteCustomerRow[]> {
    return apiRequest<SiteCustomerRow[]>(`/planning/site-customers?siteId=${encodeURIComponent(siteId)}`);
  },
};
