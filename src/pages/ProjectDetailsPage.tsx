import { useEffect, useState } from "react";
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
import { getProjectByIdRequest } from "../api/projectApi";
import { getProjectDatasetsRequest } from "../api/datasetApi";
import { getProjectExperimentsRequest } from "../api/experimentApi";
import type { ProjectResponse } from "../types/project";
import type { DatasetSummaryResponse } from "../types/dataset";
import type { ExperimentResponse } from "../types/experiment";
import ExperimentCard from "../components/ExperimentCard";

export default function ProjectDetailsPage() {
  const { id } = useParams();

  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [datasets, setDatasets] = useState<DatasetSummaryResponse[]>([]);
  const [experiments, setExperiments] = useState<ExperimentResponse[]>([]);

  const [loading, setLoading] = useState(true);
  const [datasetsLoading, setDatasetsLoading] = useState(true);
  const [experimentsLoading, setExperimentsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    const loadProject = async () => {
      try {
        setLoading(true);
        const data = await getProjectByIdRequest(id);
        setProject(data);
      } catch (e) {
        console.error(e);
        setError("Не удалось загрузить проект");
      } finally {
        setLoading(false);
      }
    };

    loadProject();
  }, [id]);

  useEffect(() => {
    if (!id) return;

    const loadDatasets = async () => {
      try {
        setDatasetsLoading(true);
        const data = await getProjectDatasetsRequest(id);
        setDatasets(data);
      } catch (e) {
        console.error(e);
      } finally {
        setDatasetsLoading(false);
      }
    };

    loadDatasets();
  }, [id]);

  useEffect(() => {
    if (!id) return;

    const loadExperiments = async () => {
      try {
        setExperimentsLoading(true);
        const data = await getProjectExperimentsRequest(id);
        setExperiments(data);
      } catch (e) {
        console.error(e);
      } finally {
        setExperimentsLoading(false);
      }
    };

    loadExperiments();
  }, [id]);

  if (loading) {
    return (
      <Container sx={{ mt: 4 }}>
        <Typography>Загрузка...</Typography>
      </Container>
    );
  }

  if (error || !project) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error || "Проект не найден"}</Alert>
      </Container>
    );
  }

  const datasetsCount = datasets.length;
  const experimentsCount = experiments.length;
  const latestDataset = datasets[0] ?? null;
  const latestExperiment = experiments[0] ?? null;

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
                <Typography variant="h4">{project.name}</Typography>
                <Typography sx={{ mt: 1 }} color="text.secondary">
                  {project.description || "Без описания"}
                </Typography>
              </Box>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                <Button
                  variant="contained"
                  component={Link}
                  to={`/projects/${project.id}/datasets/upload`}
                >
                  Загрузить датасет
                </Button>

                {datasets.length > 0 && (
                  <Button
                    variant="outlined"
                    component={Link}
                    to={`/datasets/${datasets[0].id}/experiments/new`}
                  >
                    Создать эксперимент
                  </Button>
                )}
              </Stack>
            </Box>

            <Typography variant="body2" color="text.secondary">
              Создан: {new Date(project.createdAt).toLocaleString()}
            </Typography>
          </Stack>
        </Paper>

        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr 1fr 1fr" },
          }}
        >
          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Датасеты
              </Typography>
              <Typography variant="h4">{datasetsCount}</Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Эксперименты
              </Typography>
              <Typography variant="h4">{experimentsCount}</Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Последний датасет
              </Typography>
              <Typography variant="h6">
                {latestDataset ? latestDataset.name : "Нет данных"}
              </Typography>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography color="text.secondary" gutterBottom>
                Последний эксперимент
              </Typography>
              <Typography variant="h6">
                {latestExperiment ? latestExperiment.name : "Нет данных"}
              </Typography>
            </CardContent>
          </Card>
        </Box>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Датасеты проекта
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {datasetsLoading ? (
            <Typography color="text.secondary">Загрузка датасетов...</Typography>
          ) : datasets.length === 0 ? (
            <Alert severity="info">
              В проекте пока нет датасетов. Загрузите Excel-файл, чтобы начать работу.
            </Alert>
          ) : (
            <Stack spacing={2}>
              {datasets.map((dataset) => (
                <Card key={dataset.id} variant="outlined">
                  <CardContent>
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
                        <Typography variant="h6">{dataset.name}</Typography>

                        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                          Файл: {dataset.sourceFileName}
                        </Typography>

                        <Stack
                          direction="row"
                          spacing={1}
                          sx={{ mt: 1, flexWrap: "wrap", rowGap: 1 }}
                        >
                          <Chip label={`Лист: ${dataset.sheetName}`} size="small" />
                          <Chip label={`Ориентация: ${dataset.orientation}`} size="small" />
                          <Chip label={`Частота: ${dataset.frequency ?? "—"}`} size="small" />
                          <Chip label={`Точек: ${dataset.pointsCount}`} size="small" />
                          <Chip
                            label={`Target: ${dataset.targetSeriesName ?? "—"}`}
                            size="small"
                          />
                          <Chip
                            label={`Exogenous: ${dataset.exogenousSeriesNames.length}`}
                            size="small"
                          />
                        </Stack>

                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Загружен: {new Date(dataset.createdAt).toLocaleString()}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={2}>
                        <Button
                          variant="outlined"
                          component={Link}
                          to={`/datasets/${dataset.id}`}
                        >
                          Открыть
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
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Эксперименты проекта
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {experimentsLoading ? (
            <Typography color="text.secondary">Загрузка экспериментов...</Typography>
          ) : experiments.length === 0 ? (
            <Alert severity="info">
              В проекте пока нет экспериментов.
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
