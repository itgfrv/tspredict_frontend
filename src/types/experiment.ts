export type CreateExperimentRequest = {
  name: string;
  datasetId: string;
  modelIds: string[];
  horizon: number;
  forecastMode: "IN_SAMPLE" | "OUT_OF_SAMPLE";
  decompositionEnabled: boolean;
  ensembleEnabled: boolean;
  ensembleMode: "NONE" | "MEAN" | "MANUAL_WEIGHTED";
  ensembleConfig: Record<string, unknown>;
  parameters: Record<string, Record<string, unknown>>;
};

export type ExperimentResponse = {
  id: string;
  projectId: string;
  datasetId: string;
  name: string;
  status: string;
  horizon: number;
  forecastMode: string;
  decompositionEnabled: boolean;
  ensembleEnabled: boolean;
  ensembleMode: string;
  ensembleConfigJson: string | null;
  ensembleResultJson: string | null;
  createdAt: string;
  updatedAt: string;
};
export type EnsembleResultPayload = {
  mode: string;
  weights: Record<string, number>;
  forecast: {
    timestamps: string[];
    values: number[];
  };
  actual: {
    timestamps: string[];
    values: number[];
  } | null;
  metrics: {
    mae: number | null;
    rmse: number | null;
  } | null;
};

export type ExperimentRunResponse = {
  id: string;
  experimentId: string;
  modelId: string;
  modelDisplayName: string;
  modelKey: string;
  status: string;
  parametersJson: string | null;
  resultJson: string | null;
  errorMessage: string | null;
  externalJobId: string | null;
  mae: number | null;
  rmse: number | null;
  createdAt: string;
  updatedAt: string;
};

export type ExperimentResultResponse = {
  id: string;
  status: string;
  resultJson: string | null;
};

export type ExperimentSeriesPayload = {
  timestamps: string[];
  values: number[];
};

export type ExperimentMetricsPayload = {
  mae: number | null;
  rmse: number | null;
};

export type ExperimentResultPayload = {
  mode: string;
  train: ExperimentSeriesPayload | null;
  actual: ExperimentSeriesPayload | null;
  forecast: ExperimentSeriesPayload;
  metrics: ExperimentMetricsPayload | null;
};
