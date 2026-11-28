import { apiRequest } from "./apiClient";

export type PlumberCategory = "plumber" | "labour";

export type PlumberOption = {
  id: string;
  name: string;
  /** "plumber" or "labour" (older servers send nothing: treated as plumber). */
  category: PlumberCategory;
};

type BackendPlumber = { id: string; name: string; category?: PlumberCategory | null };

const toOption = (row: BackendPlumber): PlumberOption => ({
  id: row.id,
  name: row.name,
  category: row.category === "labour" ? "labour" : "plumber",
});

/** "Name (Labour)" for labour, plain name for plumbers. */
export function plumberLabel(option: Pick<PlumberOption, "name" | "category">) {
  return option.category === "labour" ? `${option.name} (Labour)` : option.name;
}

export const plumbersApi = {
  /** Everyone the user may pick (the server limits supervisors to their projects' people). */
  async listOptions(params: { projectId?: string; category?: PlumberCategory } = {}): Promise<PlumberOption[]> {
    const query = new URLSearchParams({ limit: "1000" });
    if (params.projectId) query.set("projectId", params.projectId);
    if (params.category) query.set("category", params.category);
    const response = await apiRequest<BackendPlumber[]>(`/plumbers?${query.toString()}`, { method: "GET" });
    return (response ?? []).map(toOption);
  },
};
