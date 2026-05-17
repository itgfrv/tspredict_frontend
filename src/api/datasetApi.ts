import { apiClient } from "./client";
import type {
  DatasetDetailsResponse,
  DatasetResponse,
  DatasetSeriesResponse,
  DatasetSummaryResponse,
} from "../types/dataset";

export type UploadDatasetPayload = {
  projectId: string;
  file: File;
  name: string;
  sheetName: string;
  orientation: "VERTICAL" | "HORIZONTAL";
  frequency?: string;
  dateColumnName?: string;
  valueColumnName?: string;
  exogenousColumnNames?: string[];
  dateRowIndex?: number;
  valueRowIndex?: number;
  exogenousRowIndexes?: number[];
};

export const uploadDatasetRequest = async (
  payload: UploadDatasetPayload
) => {
  const formData = new FormData();

  formData.append("file", payload.file);
  formData.append("name", payload.name);
  formData.append("sheetName", payload.sheetName);
  formData.append("orientation", payload.orientation);

  if (payload.frequency) {
    formData.append("frequency", payload.frequency);
  }

  if (payload.orientation === "VERTICAL") {
    if (payload.dateColumnName) {
      formData.append("dateColumnName", payload.dateColumnName);
    }
    if (payload.valueColumnName) {
      formData.append("valueColumnName", payload.valueColumnName);
    }
    if (payload.exogenousColumnNames?.length) {
      formData.append(
        "exogenousColumnNames",
        payload.exogenousColumnNames.join(",")
      );
    }
  }

  if (payload.orientation === "HORIZONTAL") {
    if (payload.dateRowIndex !== undefined) {
      formData.append("dateRowIndex", String(payload.dateRowIndex));
    }
    if (payload.valueRowIndex !== undefined) {
      formData.append("valueRowIndex", String(payload.valueRowIndex));
    }
    if (payload.exogenousRowIndexes?.length) {
      formData.append(
        "exogenousRowIndexes",
        payload.exogenousRowIndexes.join(",")
      );
    }
  }

  const { data } = await apiClient.post<DatasetResponse>(
    `/api/projects/${payload.projectId}/datasets`,
    formData
  );

  return data;
};

export const getProjectDatasetsRequest = async (projectId: string) => {
  const { data } = await apiClient.get<DatasetSummaryResponse[]>(
    `/api/projects/${projectId}/datasets`
  );
  return data;
};

export const getDatasetByIdRequest = async (datasetId: string) => {
  const { data } = await apiClient.get<DatasetDetailsResponse>(
    `/api/datasets/${datasetId}`
  );
  return data;
};

export const getDatasetSeriesRequest = async (datasetId: string) => {
  const { data } = await apiClient.get<DatasetSeriesResponse>(
    `/api/datasets/${datasetId}/series`
  );
  return data;
};
