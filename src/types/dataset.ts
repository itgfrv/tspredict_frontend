export type DatasetSummaryResponse = {
  id: string;
  name: string;
  sourceFileName: string;
  sheetName: string;
  orientation: string;
  frequency: string | null;
  pointsCount: number;
  targetSeriesName: string | null;
  exogenousSeriesNames: string[];
  createdAt: string;
};

export type DatasetResponse = {
  id: string;
  name: string;
  sourceFileName: string;
  sourceFilePath: string;
  normalizedCsvPath: string | null;
  sheetName: string;
  orientation: string;
  dateColumnName: string | null;
  valueColumnName: string | null;
  pointsCount: number;
  targetSeriesName: string | null;
  exogenousSeriesNames: string[];
};

export type DatasetDetailsResponse = {
  id: string;
  projectId: string;
  name: string;
  sourceFileName: string;
  sourceFilePath: string;
  normalizedCsvPath: string | null;
  sheetName: string;
  orientation: string;
  dateColumnName: string | null;
  valueColumnName: string | null;
  exogenousColumnNames: string[];
  dateRowIndex: number | null;
  valueRowIndex: number | null;
  exogenousRowIndexes: number[];
  targetSeriesName: string | null;
  exogenousSeriesNames: string[];
  frequency: string | null;
  pointsCount: number;
  createdAt: string;
  updatedAt: string;
};

export type DatasetSeriesPointResponse = {
  timestamp: string;
  value: number;
  exogenous: Record<string, number>;
};

export type DatasetSeriesResponse = {
  datasetId: string;
  targetSeriesName: string | null;
  exogenousSeriesNames: string[];
  points: DatasetSeriesPointResponse[];
};
