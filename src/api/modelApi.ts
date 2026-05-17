import { apiClient } from "./client";
import type { ModelRegistryResponse, RegisterModelRequest } from "../types/model";

export const registerModelRequest = async (payload: RegisterModelRequest) => {
  const { data } = await apiClient.post<ModelRegistryResponse>(
    "/api/models/register",
    payload
  );
  return data;
};

export const getModelsRequest = async () => {
  const { data } = await apiClient.get<ModelRegistryResponse[]>("/api/models");
  return data;
};

export const getAllModelsRequest = async () => {
  const { data } = await apiClient.get<ModelRegistryResponse[]>("/api/models/all");
  return data;
};