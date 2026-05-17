import { apiClient } from "./client";
import type { CreateProjectRequest, ProjectResponse } from "../types/project";

export const getProjectsRequest = async () => {
  const { data } = await apiClient.get<ProjectResponse[]>("/api/projects");
  return data;
};

export const createProjectRequest = async (payload: CreateProjectRequest) => {
  const { data } = await apiClient.post<ProjectResponse>("/api/projects", payload);
  return data;
};

export const getProjectByIdRequest = async (id: string) => {
  const { data } = await apiClient.get<ProjectResponse>(`/api/projects/${id}`);
  return data;
};