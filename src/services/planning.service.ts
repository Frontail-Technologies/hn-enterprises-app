import { apiRequest } from "./apiClient";

/**
 * Project-wise planning: one plan (morning) and one DPR (evening) per
 * supervisor, project and day, with a quantity per task (task ids from
 * constants/dprTasks.ts).
 */

export type PlanStatus = "submitted" | "approved" | "sent_back";
export type DprStatus = "draft" | "submitted" | "approved";

export type PlanningEvidenceFile = {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType?: string;
  capturedAt?: string;
};

export type ProjectDprManpower = { plumberId?: string; name: string; category?: "plumber" | "labour" };
/** Plumbers / labour on one task (same shape as manpower). */
export type ProjectTaskWorker = ProjectDprManpower;
export type ProjectPlanTask = { id: string; qty?: string; workers?: ProjectTaskWorker[] };
export type ProjectDprTask = { id: string; plannedQty?: string; doneQty?: string; delayReason?: string; workers?: ProjectTaskWorker[] };

export type ProjectPlan = {
  id: string;
  projectId: string;
  projectName: string | null;
  supervisorId: string | null;
  supervisorName: string | null;
  date: string;
  tasks: ProjectPlanTask[];
  remarks: string | null;
  status: PlanStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  reviewedByName: string | null;
  updatedAt?: string;
};

export type ProjectDpr = {
  id: string;
  projectId: string;
  projectName: string | null;
  supervisorId: string | null;
  supervisorName: string | null;
  date: string;
  tasks: ProjectDprTask[];
  manpower: ProjectDprManpower[];
  remarks: string | null;
  evidence: PlanningEvidenceFile[] | null;
  status: DprStatus;
  submittedAt: string | null;
  updatedAt?: string;
};

export type PlanningListParams = { projectId?: string; date?: string; from?: string; to?: string };

function listQuery(params: PlanningListParams) {
  const query = new URLSearchParams();
  if (params.projectId) query.set("projectId", params.projectId);
  if (params.date) query.set("date", params.date);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  return query.toString();
}

export const planningApi = {
  /** The user's own plans (the server limits supervisors to their entries and projects). */
  listPlans(params: PlanningListParams): Promise<ProjectPlan[]> {
    return apiRequest<ProjectPlan[]>(`/planning/project-plans?${listQuery(params)}`);
  },

  /** Saving again re-submits a sent-back plan; an approved plan is refused (403). */
  upsertPlan(body: { projectId: string; date: string; tasks: ProjectPlanTask[]; remarks?: string }): Promise<ProjectPlan> {
    return apiRequest<ProjectPlan>("/planning/project-plans", { method: "PUT", body: JSON.stringify(body) });
  },

  listDprs(params: PlanningListParams): Promise<ProjectDpr[]> {
    return apiRequest<ProjectDpr[]>(`/planning/project-dprs?${listQuery(params)}`);
  },

  upsertDpr(body: {
    projectId: string;
    date: string;
    tasks: ProjectDprTask[];
    manpower?: ProjectDprManpower[];
    remarks?: string;
    evidence?: PlanningEvidenceFile[];
    status?: "draft" | "submitted";
  }): Promise<ProjectDpr> {
    return apiRequest<ProjectDpr>("/planning/project-dprs", { method: "PUT", body: JSON.stringify(body) });
  },
};
