import { apiRequest } from "./apiClient";

export type ProjectOption = {
  id: string;
  name: string;
  code: string | null;
  city: string | null;
};

export const projectsApi = {
  async list(): Promise<ProjectOption[]> {
    return apiRequest<ProjectOption[]>("/projects?limit=200");
  },


};
