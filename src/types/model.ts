export type RegisterModelRequest = {
  serviceUrl: string;
};

export type ModelRegistryResponse = {
  id: string;
  modelKey: string;
  displayName: string;
  kind: string;
  serviceUrl: string;
  enabled: boolean;
  supportsAsync: boolean;
  supportsExogenous: boolean;
  description: string | null;
  createdAt: string;
  metadataJson?: string | null;
};

export type ModelParameterMetadata = {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: unknown;
  description?: string | null;
};

export type ModelServiceMetadataResponse = {
  modelKey: string;
  displayName: string;
  kind: string;
  supportsAsync: boolean;
  supportsExogenous?: boolean;
  description?: string | null;
  parameters: ModelParameterMetadata[];
};
