import { apiClient } from "./client";
import type {
  CreateExperimentRequest,
  ExperimentResponse,
  ExperimentResultResponse,
  ExperimentRunResponse,
} from "../types/experiment";

function getFilenameFromContentDisposition(
  contentDisposition: string | undefined
): string | null {
  if (!contentDisposition) return null;

  const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1].replace(/"/g, ""));
  }

  const filenameMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
  return filenameMatch?.[1] ?? null;
}

export const createExperimentRequest = async (
  projectId: string,
  payload: CreateExperimentRequest
) => {
  const { data } = await apiClient.post<ExperimentResponse>(
    `/api/projects/${projectId}/experiments`,
    payload
  );
  return data;
};

export const getExperimentByIdRequest = async (experimentId: string) => {
  const { data } = await apiClient.get<ExperimentResponse>(
    `/api/experiments/${experimentId}`
  );
  return data;
};

export const getExperimentRunsRequest = async (experimentId: string) => {
  const { data } = await apiClient.get<ExperimentRunResponse[]>(
    `/api/experiments/${experimentId}/runs`
  );
  return data;
};

export const getExperimentResultRequest = async (experimentId: string) => {
  const { data } = await apiClient.get<ExperimentResultResponse>(
    `/api/experiments/${experimentId}/result`
  );
  return data;
};

export const downloadExperimentResultsWorkbookRequest = async (
  experimentId: string
) => {
  const response = await apiClient.get<Blob>(
    `/api/experiments/${experimentId}/results.xlsx`,
    {
      responseType: "blob",
    }
  );

  return {
    blob: response.data,
    filename:
      getFilenameFromContentDisposition(response.headers["content-disposition"]) ??
      `experiment-${experimentId}-results.xlsx`,
  };
};

export const getProjectExperimentsRequest = async (projectId: string) => {
  const { data } = await apiClient.get<ExperimentResponse[]>(
    `/api/projects/${projectId}/experiments`
  );
  return data;
};

export const getDatasetExperimentsRequest = async (datasetId: string) => {
  const { data } = await apiClient.get<ExperimentResponse[]>(
    `/api/datasets/${datasetId}/experiments`
  );
  return data;
};
