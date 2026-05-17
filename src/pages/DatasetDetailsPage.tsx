import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { Link, useParams } from "react-router-dom";
import {
  getDatasetByIdRequest,
  getDatasetSeriesRequest,
} from "../api/datasetApi";
import { getDatasetExperimentsRequest } from "../api/experimentApi";
import type {
  DatasetDetailsResponse,
  DatasetSeriesResponse,
} from "../types/dataset";
import type { ExperimentResponse } from "../types/experiment";
import DatasetPreviewChart from "../components/DatasetPreviewChart";
import ExperimentCard from "../components/ExperimentCard";

export default function DatasetDetailsPage() {
  const { datasetId } = useParams();

  const [dataset, setDataset] = useState<DatasetDetailsResponse | null>(null);
  const [series, setSeries] = useState<DatasetSeriesResponse | null>(null);
  const [experiments, setExperiments] = useState<ExperimentResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [seriesLoading, setSeriesLoading] = useState(true);
  const [experimentsLoading, setExperimentsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!datasetId) return;

    const loadDataset = async () => {
      try {
        setLoading(true);
        const data = await getDatasetByIdRequest(datasetId);
        setDataset(data);
      } catch (e) {
        console.error(e);
        setError("Не удалось загрузить датасет");
      } finally {
        setLoading(false);
      }
    };

    loadDataset();
  }, [datasetId]);

  useEffect(() => {
    if (!datasetId) return;

    const loadSeries = async () => {
      try {
        setSeriesLoading(true);
        const data = await getDatasetSeriesRequest(datasetId);
        setSeries(data);
      } catch (e) {
        console.error(e);
      } finally {
        setSeriesLoading(false);
      }
    };

    loadSeries();
  }, [datasetId]);

  useEffect(() => {
    if (!datasetId) return;

    const loadExperiments = async () => {
      try {
        setExperimentsLoading(true);
        const data = await getDatasetExperimentsRequest(datasetId);
        setExperiments(data);
      } catch (e) {
        console.error(e);
      } finally {
        setExperimentsLoading(false);
      }
    };

    loadExperiments();
  }, [datasetId]);

  if (loading) {
    return (
      <Container sx={{ mt: 4 }}>
        <Typography>Загрузка...</Typography>
      </Container>
    );
  }

  if (error || !dataset) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error || "Датасет не найден"}</Alert>
      </Container>
    );
  }

  return (
    <Container sx={{ mt: 4, mb: 6 }}>
      <Stack spacing={3}>
        <Paper sx={{ p: 4 }}>
          <Stack spacing={2}>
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
                <Typography variant="h4">{dataset.name}</Typography>
                <Typography sx={{ mt: 1 }} color="text.secondary">
                  Файл: {dataset.sourceFileName}
                </Typography>
              </Box>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <Button
                  variant="outlined"
                  component={Link}
                  to={`/projects/${dataset.projectId}`}
                >
                  К проекту
                </Button>

                <Button
                  variant="contained"
                  component={Link}
                  to={`/datasets/${dataset.id}/experiments/new`}
                >
                  Создать эксперимент
                </Button>
              </Stack>
            </Box>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Метаданные датасета
          </Typography>

          <Divider sx={{ mb: 3 }} />

          <Stack spacing={2}>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              <Chip label={`Лист: ${dataset.sheetName}`} />
              <Chip label={`Ориентация: ${dataset.orientation}`} />
              <Chip label={`Частота: ${dataset.frequency ?? "—"}`} />
              <Chip label={`Точек: ${dataset.pointsCount}`} />
              <Chip label={`Целевой ряд: ${dataset.targetSeriesName ?? "—"}`} />
              <Chip
                label={`Признаков: ${dataset.exogenousSeriesNames.length}`}
              />
            </Box>

            <Box>
              <Typography sx={{ mb: 1 }}>
                <strong>Вспомогательные ряды:</strong>
              </Typography>
              {dataset.exogenousSeriesNames.length > 0 ? (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {dataset.exogenousSeriesNames.map((name) => (
                    <Chip key={name} label={name} size="small" />
                  ))}
                </Box>
              ) : (
                <Typography color="text.secondary">—</Typography>
              )}
            </Box>

            <Typography>
              <strong>Колонка даты:</strong> {dataset.dateColumnName ?? "—"}
            </Typography>

            <Typography>
              <strong>Колонка значения:</strong> {dataset.valueColumnName ?? "—"}
            </Typography>

            <Typography>
              <strong>Колонки признаков:</strong>{" "}
              {dataset.exogenousColumnNames.length > 0
                ? dataset.exogenousColumnNames.join(", ")
                : "—"}
            </Typography>

            <Typography>
              <strong>Строка даты:</strong>{" "}
              {dataset.dateRowIndex !== null ? dataset.dateRowIndex : "—"}
            </Typography>

            <Typography>
              <strong>Строка значения:</strong>{" "}
              {dataset.valueRowIndex !== null ? dataset.valueRowIndex : "—"}
            </Typography>

            <Typography>
              <strong>Строки признаков:</strong>{" "}
              {dataset.exogenousRowIndexes.length > 0
                ? dataset.exogenousRowIndexes.join(", ")
                : "—"}
            </Typography>

            <Typography>
              <strong>Исходный файл в хранилище:</strong> {dataset.sourceFilePath}
            </Typography>

            <Typography>
              <strong>Нормализованный CSV:</strong>{" "}
              {dataset.normalizedCsvPath ?? "—"}
            </Typography>
          </Stack>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Временной ряд
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {seriesLoading ? (
            <Typography color="text.secondary">Загрузка ряда...</Typography>
          ) : (
            <DatasetPreviewChart
              data={series?.points ?? []}
              targetSeriesName={
                series?.targetSeriesName ?? dataset.targetSeriesName
              }
              exogenousSeriesNames={
                series?.exogenousSeriesNames ?? dataset.exogenousSeriesNames
              }
            />
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Эксперименты по датасету
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {experimentsLoading ? (
            <Typography color="text.secondary">Загрузка экспериментов...</Typography>
          ) : experiments.length === 0 ? (
            <Alert severity="info">
              Для этого датасета пока нет экспериментов.
            </Alert>
          ) : (
            <Stack spacing={2}>
              {experiments.map((experiment) => (
                <ExperimentCard key={experiment.id} experiment={experiment} />
              ))}
            </Stack>
          )}
        </Paper>
      </Stack>
    </Container>
  );
}
