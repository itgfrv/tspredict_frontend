import { useCallback, useEffect, useMemo, useState } from "react";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { Link, useParams } from "react-router-dom";
import {
  downloadExperimentResultsWorkbookRequest,
  getExperimentByIdRequest,
  getExperimentRunsRequest,
} from "../api/experimentApi";
import type {
  EnsembleResultPayload,
  ExperimentResponse,
  ExperimentResultPayload,
  ExperimentRunResponse,
} from "../types/experiment";
import ExperimentResultChart from "../components/ExperimentResultChart";

type CombinedChartPoint = {
  timestamp: string;
  train?: number | null;
  actual?: number | null;
  forecast?: number | null;
};

type EnsembleChartPoint = {
  timestamp: string;
  actual?: number | null;
  forecast?: number | null;
};

const POLLING_INTERVAL_MS = 3000;
const ACTIVE_EXPERIMENT_STATUSES = new Set(["PENDING", "RUNNING"]);
const ACTIVE_RUN_STATUSES = new Set(["PENDING", "RUNNING"]);

function mergeRunSeries(result: ExperimentResultPayload): CombinedChartPoint[] {
  const byTimestamp = new Map<string, CombinedChartPoint>();

  const putPoint = (
    timestamp: string,
    field: "train" | "actual" | "forecast",
    value: number
  ) => {
    const existing = byTimestamp.get(timestamp) ?? { timestamp };
    existing[field] = value;
    byTimestamp.set(timestamp, existing);
  };

  result.train?.timestamps.forEach((timestamp, index) => {
    const value = result.train?.values[index];
    if (typeof value === "number") {
      putPoint(timestamp, "train", value);
    }
  });

  result.actual?.timestamps.forEach((timestamp, index) => {
    const value = result.actual?.values[index];
    if (typeof value === "number") {
      putPoint(timestamp, "actual", value);
    }
  });

  result.forecast.timestamps.forEach((timestamp, index) => {
    const value = result.forecast.values[index];
    if (typeof value === "number") {
      putPoint(timestamp, "forecast", value);
    }
  });

  return Array.from(byTimestamp.values()).sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );
}

function mergeEnsembleSeries(result: EnsembleResultPayload): EnsembleChartPoint[] {
  const byTimestamp = new Map<string, EnsembleChartPoint>();

  result.actual?.timestamps.forEach((timestamp, index) => {
    const value = result.actual?.values[index];
    const existing = byTimestamp.get(timestamp) ?? { timestamp };
    if (typeof value === "number") {
      existing.actual = value;
    }
    byTimestamp.set(timestamp, existing);
  });

  result.forecast.timestamps.forEach((timestamp, index) => {
    const value = result.forecast.values[index];
    const existing = byTimestamp.get(timestamp) ?? { timestamp };
    if (typeof value === "number") {
      existing.forecast = value;
    }
    byTimestamp.set(timestamp, existing);
  });

  return Array.from(byTimestamp.values()).sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp)
  );
}

function chooseBestRun(runs: ExperimentRunResponse[]): ExperimentRunResponse | null {
  const completedRuns = runs.filter((run) => run.status === "COMPLETED");

  if (completedRuns.length === 0) {
    return null;
  }

  const ranked = [...completedRuns].sort((a, b) => {
    const aRmse = a.rmse ?? Number.POSITIVE_INFINITY;
    const bRmse = b.rmse ?? Number.POSITIVE_INFINITY;

    if (aRmse !== bRmse) {
      return aRmse - bRmse;
    }

    const aMae = a.mae ?? Number.POSITIVE_INFINITY;
    const bMae = b.mae ?? Number.POSITIVE_INFINITY;

    return aMae - bMae;
  });

  return ranked[0] ?? null;
}

function formatMetric(value: number | null | undefined): string {
  return value !== null && value !== undefined ? value.toFixed(4) : "—";
}

function getStatusColor(status: string) {
  switch (status) {
    case "COMPLETED":
      return "success" as const;
    case "PARTIAL":
      return "warning" as const;
    case "FAILED":
      return "error" as const;
    case "RUNNING":
      return "info" as const;
    case "PENDING":
      return "default" as const;
    default:
      return "default" as const;
  }
}

export default function ExperimentDetailsPage() {
  const { experimentId } = useParams();

  const [experiment, setExperiment] = useState<ExperimentResponse | null>(null);
  const [runs, setRuns] = useState<ExperimentRunResponse[]>([]);
  const [selectedRunId, setSelectedRunId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadError, setDownloadError] = useState("");
  const [isDownloadingWorkbook, setIsDownloadingWorkbook] = useState(false);

  const loadExperiment = useCallback(async (showLoader: boolean) => {
    if (!experimentId) return;

    try {
      if (showLoader) {
        setLoading(true);
      }

      const [experimentData, runsData] = await Promise.all([
        getExperimentByIdRequest(experimentId),
        getExperimentRunsRequest(experimentId),
      ]);

      setError("");
      setExperiment(experimentData);
      setRuns(runsData);

      setSelectedRunId((currentRunId) => {
        if (runsData.some((run) => run.id === currentRunId)) {
          return currentRunId;
        }

        const bestRun = chooseBestRun(runsData);
        return bestRun?.id ?? runsData[0]?.id ?? "";
      });
    } catch (e) {
      console.error(e);
      if (showLoader) {
        setError("Не удалось загрузить эксперимент");
      }
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, [experimentId]);

  useEffect(() => {
    void loadExperiment(true);
  }, [loadExperiment]);

  const handleDownloadWorkbook = async () => {
    if (!experimentId) return;

    setDownloadError("");
    setIsDownloadingWorkbook(true);

    try {
      const { blob, filename } =
        await downloadExperimentResultsWorkbookRequest(experimentId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error("Failed to download experiment results workbook", e);
      setDownloadError("Не удалось скачать Excel с результатами эксперимента");
    } finally {
      setIsDownloadingWorkbook(false);
    }
  };

  const sortedRuns = useMemo(() => {
    return [...runs].sort((a, b) => {
      const statusPriority = (status: string) => {
        if (status === "COMPLETED") return 0;
        if (status === "RUNNING") return 1;
        if (status === "PENDING") return 2;
        return 3;
      };

      const statusDiff = statusPriority(a.status) - statusPriority(b.status);
      if (statusDiff !== 0) return statusDiff;

      const aRmse = a.rmse ?? Number.POSITIVE_INFINITY;
      const bRmse = b.rmse ?? Number.POSITIVE_INFINITY;
      if (aRmse !== bRmse) return aRmse - bRmse;

      const aMae = a.mae ?? Number.POSITIVE_INFINITY;
      const bMae = b.mae ?? Number.POSITIVE_INFINITY;
      return aMae - bMae;
    });
  }, [runs]);

  const bestRun = useMemo(() => chooseBestRun(runs), [runs]);

  const selectedRun = useMemo(() => {
    return runs.find((run) => run.id === selectedRunId) ?? bestRun ?? runs[0] ?? null;
  }, [runs, selectedRunId, bestRun]);

  const shouldPoll = useMemo(() => {
    return (
      (experiment?.status
        ? ACTIVE_EXPERIMENT_STATUSES.has(experiment.status)
        : false) ||
      runs.some((run) => ACTIVE_RUN_STATUSES.has(run.status))
    );
  }, [experiment, runs]);

  useEffect(() => {
    if (!shouldPoll) return;

    const intervalId = window.setInterval(() => {
      void loadExperiment(false);
    }, POLLING_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [shouldPoll, loadExperiment]);

  const parsedRunResult = useMemo(() => {
    if (selectedRun?.status !== "COMPLETED" || !selectedRun.resultJson) {
      return null;
    }

    try {
      return JSON.parse(selectedRun.resultJson) as ExperimentResultPayload;
    } catch (e) {
      console.error("Failed to parse run resultJson", e);
      return null;
    }
  }, [selectedRun]);

  const parsedRunParameters = useMemo(() => {
    if (!selectedRun?.parametersJson) return null;

    try {
      return JSON.parse(selectedRun.parametersJson) as Record<string, unknown>;
    } catch (e) {
      console.error("Failed to parse run parametersJson", e);
      return null;
    }
  }, [selectedRun]);

  const parsedEnsembleResult = useMemo(() => {
    if (!experiment?.ensembleResultJson) return null;

    try {
      return JSON.parse(experiment.ensembleResultJson) as EnsembleResultPayload;
    } catch (e) {
      console.error("Failed to parse ensembleResultJson", e);
      return null;
    }
  }, [experiment]);

  const runChartData = useMemo(() => {
    if (!parsedRunResult) return [];
    return mergeRunSeries(parsedRunResult);
  }, [parsedRunResult]);

  const ensembleChartData = useMemo(() => {
    if (!parsedEnsembleResult) return [];
    return mergeEnsembleSeries(parsedEnsembleResult);
  }, [parsedEnsembleResult]);

  if (loading) {
    return (
      <Container sx={{ mt: 4 }}>
        <Typography>Загрузка...</Typography>
      </Container>
    );
  }

  if (error || !experiment) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error || "Эксперимент не найден"}</Alert>
      </Container>
    );
  }

  return (
    <Container sx={{ mt: 4, mb: 6 }}>
      <Stack spacing={3}>
        <Paper sx={{ p: 4 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", md: "center" },
              flexDirection: { xs: "column", md: "row" },
              gap: 2,
            }}
          >
            <Box>
              <Typography variant="h4">{experiment.name}</Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
                <Chip
                  label={`Статус: ${experiment.status}`}
                  color={getStatusColor(experiment.status)}
                />
                {shouldPoll && <Chip label="Обновляется" color="info" />}
              </Box>
            </Box>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Button
                variant="contained"
                startIcon={<DownloadRoundedIcon />}
                onClick={handleDownloadWorkbook}
                disabled={isDownloadingWorkbook}
              >
                {isDownloadingWorkbook ? "Скачивание..." : "Скачать Excel"}
              </Button>

              <Button
                variant="outlined"
                component={Link}
                to={`/datasets/${experiment.datasetId}`}
              >
                К датасету
              </Button>

              <Button
                variant="outlined"
                component={Link}
                to={`/projects/${experiment.projectId}`}
              >
                К проекту
              </Button>
            </Stack>
          </Box>
          {downloadError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {downloadError}
            </Alert>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Параметры эксперимента
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Stack spacing={2}>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              <Chip label={`Горизонт: ${experiment.horizon}`} />
              <Chip label={`Режим: ${experiment.forecastMode}`} />
              <Chip
                label={
                  experiment.decompositionEnabled
                    ? "С декомпозицией"
                    : "Без декомпозиции"
                }
              />
              <Chip
                label={experiment.ensembleEnabled ? "Ансамбль включён" : "Без ансамбля"}
              />
              <Chip label={`Режим ансамбля: ${experiment.ensembleMode}`} />
            </Box>

            <Typography color="text.secondary">
              Создан: {new Date(experiment.createdAt).toLocaleString()}
            </Typography>

            <Typography color="text.secondary">
              Обновлён: {new Date(experiment.updatedAt).toLocaleString()}
            </Typography>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Сравнение моделей
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {shouldPoll && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Эксперимент выполняется. Статусы запусков обновляются автоматически.
            </Alert>
          )}

          {sortedRuns.length === 0 ? (
            <Alert severity="info">Для этого эксперимента пока нет запусков.</Alert>
          ) : (
            <Stack spacing={2}>
              {sortedRuns.map((run, index) => {
                const isBest = bestRun?.id === run.id;
                const isSelected = selectedRun?.id === run.id;

                return (
                  <Card key={run.id} variant={isSelected ? "elevation" : "outlined"}>
                    <CardContent>
                      <Box
                        sx={{
                          display: "grid",
                          gap: 2,
                          gridTemplateColumns: {
                            xs: "1fr",
                            md: "2fr 1fr 1fr 1fr auto",
                          },
                          alignItems: "center",
                        }}
                      >
                        <Box>
                          <Typography variant="h6">
                            {index + 1}. {run.modelDisplayName}
                          </Typography>
                          <Typography color="text.secondary">
                            key: {run.modelKey}
                          </Typography>

                          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
                            <Chip
                              label={`Статус: ${run.status}`}
                              color={getStatusColor(run.status)}
                              size="small"
                            />
                            {isBest && (
                              <Chip
                                label="Лучшая модель"
                                color="success"
                                size="small"
                              />
                            )}
                          </Box>
                        </Box>

                        <Box>
                          <Typography color="text.secondary">MAE</Typography>
                          <Typography variant="h6">{formatMetric(run.mae)}</Typography>
                        </Box>

                        <Box>
                          <Typography color="text.secondary">RMSE</Typography>
                          <Typography variant="h6">{formatMetric(run.rmse)}</Typography>
                        </Box>

                        <Box>
                          <Typography color="text.secondary">Запуск</Typography>
                          <Typography variant="body2">
                            {new Date(run.createdAt).toLocaleString()}
                          </Typography>
                        </Box>

                        <Button
                          variant={isSelected ? "contained" : "outlined"}
                          onClick={() => setSelectedRunId(run.id)}
                        >
                          Показать
                        </Button>
                      </Box>
                      {run.status === "FAILED" && run.errorMessage && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                          {run.errorMessage}
                        </Alert>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </Stack>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Результат ансамбля
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {!experiment.ensembleEnabled || experiment.ensembleMode === "NONE" ? (
            <Alert severity="info">Ансамбль для этого эксперимента не включён.</Alert>
          ) : shouldPoll && !parsedEnsembleResult ? (
            <Alert severity="info">
              Результат ансамбля появится после завершения запусков.
            </Alert>
          ) : !parsedEnsembleResult ? (
            <Alert severity="warning">
              Ансамбль включён, но ensembleResultJson отсутствует или не распарсился.
            </Alert>
          ) : (
            <Stack spacing={3}>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                <Chip label={`Режим ансамбля: ${parsedEnsembleResult.mode}`} />
                <Chip
                  label={`MAE: ${formatMetric(parsedEnsembleResult.metrics?.mae)}`}
                />
                <Chip
                  label={`RMSE: ${formatMetric(parsedEnsembleResult.metrics?.rmse)}`}
                />
              </Box>

              <Box>
                <Typography variant="h6" sx={{ mb: 1 }}>
                  Веса ансамбля
                </Typography>

                <Stack spacing={1}>
                  {Object.entries(parsedEnsembleResult.weights).map(([modelId, weight]) => {
                    const run = runs.find((item) => item.modelId === modelId);

                    return (
                      <Typography key={modelId}>
                        <strong>{run?.modelDisplayName ?? modelId}:</strong>{" "}
                        {weight.toFixed(4)}
                      </Typography>
                    );
                  })}
                </Stack>
              </Box>

              <Box>
                <Typography variant="h6" sx={{ mb: 1 }}>
                  График ансамбля
                </Typography>

                <ExperimentResultChart data={ensembleChartData} />

                <Box sx={{ mt: 3 }}>
                  <Typography>
                    <strong>Точек в actual:</strong>{" "}
                    {parsedEnsembleResult.actual?.values.length ?? 0}
                  </Typography>
                  <Typography>
                    <strong>Точек в forecast:</strong>{" "}
                    {parsedEnsembleResult.forecast.values.length}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Результат выбранной модели
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {!selectedRun ? (
            <Alert severity="info">Выберите запуск модели.</Alert>
          ) : (
            <Stack spacing={3}>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                <Chip label={`Модель: ${selectedRun.modelDisplayName}`} />
                <Chip
                  label={`Статус: ${selectedRun.status}`}
                  color={getStatusColor(selectedRun.status)}
                />
                <Chip label={`MAE: ${formatMetric(selectedRun.mae)}`} />
                <Chip label={`RMSE: ${formatMetric(selectedRun.rmse)}`} />
                {bestRun?.id === selectedRun.id && (
                  <Chip label="Лучшая модель" color="success" />
                )}
              </Box>

              {selectedRun.status === "FAILED" && selectedRun.errorMessage && (
                <Alert severity="error">{selectedRun.errorMessage}</Alert>
              )}

              <Box>
                <Typography variant="h6" sx={{ mb: 1 }}>
                  Параметры модели
                </Typography>

                {!parsedRunParameters || Object.keys(parsedRunParameters).length === 0 ? (
                  <Alert severity="info">
                    Для этого запуска нет сохранённых параметров модели.
                  </Alert>
                ) : (
                  <Stack spacing={1}>
                    {Object.entries(parsedRunParameters).map(([key, value]) => (
                      <Typography key={key}>
                        <strong>{key}:</strong> {String(value)}
                      </Typography>
                    ))}
                  </Stack>
                )}
              </Box>

              <Box>
                <Typography variant="h6" sx={{ mb: 1 }}>
                  График прогноза модели
                </Typography>

                {selectedRun.status !== "COMPLETED" ? (
                  <Alert
                    severity={selectedRun.status === "FAILED" ? "error" : "info"}
                  >
                    {selectedRun.status === "FAILED"
                      ? "Запуск завершился с ошибкой, поэтому resultJson недоступен."
                      : "Запуск еще выполняется. График появится после статуса COMPLETED."}
                  </Alert>
                ) : !parsedRunResult ? (
                  <Alert severity="warning">
                    У выбранного запуска нет resultJson или он не распарсился.
                  </Alert>
                ) : (
                  <>
                    <ExperimentResultChart data={runChartData} />

                    <Box sx={{ mt: 3 }}>
                      <Typography>
                        <strong>Режим:</strong> {parsedRunResult.mode}
                      </Typography>
                      <Typography>
                        <strong>Точек в train:</strong>{" "}
                        {parsedRunResult.train?.values.length ?? 0}
                      </Typography>
                      <Typography>
                        <strong>Точек в actual:</strong>{" "}
                        {parsedRunResult.actual?.values.length ?? 0}
                      </Typography>
                      <Typography>
                        <strong>Точек в forecast:</strong>{" "}
                        {parsedRunResult.forecast.values.length}
                      </Typography>
                    </Box>
                  </>
                )}
              </Box>
            </Stack>
          )}
        </Paper>
      </Stack>
    </Container>
  );
}
