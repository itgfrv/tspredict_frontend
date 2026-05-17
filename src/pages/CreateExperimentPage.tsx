import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Container,
  FormControl,
  FormControlLabel,
  InputLabel,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { getDatasetByIdRequest } from "../api/datasetApi";
import { createExperimentRequest } from "../api/experimentApi";
import { getModelsRequest } from "../api/modelApi";
import type { DatasetDetailsResponse } from "../types/dataset";
import type {
  ModelParameterMetadata,
  ModelRegistryResponse,
  ModelServiceMetadataResponse,
} from "../types/model";

type ParameterValues = Record<string, Record<string, string>>;
type EnsembleMode = "NONE" | "MEAN" | "MANUAL_WEIGHTED";

function extractModelParameters(
  model: ModelRegistryResponse | null
): ModelParameterMetadata[] {
  if (!model?.metadataJson) return [];

  try {
    const parsed = JSON.parse(
      model.metadataJson
    ) as ModelServiceMetadataResponse;
    return parsed.parameters ?? [];
  } catch (e) {
    console.error("Failed to parse metadataJson", e);
    return [];
  }
}

function defaultModelParameterValues(
  parameters: ModelParameterMetadata[]
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const parameter of parameters) {
    if (parameter.defaultValue !== undefined && parameter.defaultValue !== null) {
      result[parameter.name] = String(parameter.defaultValue);
    } else {
      result[parameter.name] = "";
    }
  }

  return result;
}

function buildTypedParameters(
  parameters: ModelParameterMetadata[],
  rawValues: Record<string, string>
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const parameter of parameters) {
    const raw = (rawValues[parameter.name] ?? "").trim();
    if (!raw) continue;

    switch (parameter.type) {
      case "integer": {
        const parsed = Number.parseInt(raw, 10);
        if (!Number.isNaN(parsed)) {
          result[parameter.name] = parsed;
        }
        break;
      }

      case "number": {
        const parsed = Number.parseFloat(raw);
        if (!Number.isNaN(parsed)) {
          result[parameter.name] = parsed;
        }
        break;
      }

      case "boolean": {
        result[parameter.name] = raw === "true";
        break;
      }

      default:
        result[parameter.name] = raw;
    }
  }

  return result;
}

export default function CreateExperimentPage() {
  const { datasetId } = useParams();
  const navigate = useNavigate();

  const [dataset, setDataset] = useState<DatasetDetailsResponse | null>(null);
  const [models, setModels] = useState<ModelRegistryResponse[]>([]);

  const [name, setName] = useState("");
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>([]);
  const [horizon, setHorizon] = useState("12");
  const [forecastMode, setForecastMode] =
    useState<"IN_SAMPLE" | "OUT_OF_SAMPLE">("OUT_OF_SAMPLE");
  const [decompositionEnabled, setDecompositionEnabled] = useState(false);

  const [ensembleMode, setEnsembleMode] = useState<EnsembleMode>("NONE");
  const [parameterValues, setParameterValues] = useState<ParameterValues>({});
  const [manualWeights, setManualWeights] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!datasetId) return;

    const load = async () => {
      try {
        setLoading(true);

        const [datasetData, modelsData] = await Promise.all([
          getDatasetByIdRequest(datasetId),
          getModelsRequest(),
        ]);

        setDataset(datasetData);
        setModels(modelsData);
        setName((currentName) =>
          currentName || `Experiment for ${datasetData.name}`
        );

        if (modelsData.length > 0) {
          const firstModelId = modelsData[0].id;
          setSelectedModelIds([firstModelId]);
        }
      } catch (e) {
        console.error(e);
        setError("Не удалось загрузить данные для создания эксперимента");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [datasetId]);

  const selectedModels = useMemo(() => {
    return models.filter((model) => selectedModelIds.includes(model.id));
  }, [models, selectedModelIds]);

  useEffect(() => {
    setParameterValues((prev) => {
      const next = { ...prev };

      selectedModels.forEach((model) => {
        if (!next[model.id]) {
          const parameters = extractModelParameters(model);
          next[model.id] = defaultModelParameterValues(parameters);
        }
      });

      Object.keys(next).forEach((modelId) => {
        if (!selectedModelIds.includes(modelId)) {
          delete next[modelId];
        }
      });

      return next;
    });
  }, [selectedModelIds, selectedModels]);

  useEffect(() => {
    setManualWeights((prev) => {
      const next = { ...prev };

      selectedModelIds.forEach((modelId) => {
        if (!(modelId in next)) {
          next[modelId] = "";
        }
      });

      Object.keys(next).forEach((modelId) => {
        if (!selectedModelIds.includes(modelId)) {
          delete next[modelId];
        }
      });

      return next;
    });
  }, [selectedModelIds]);

  const handleParameterChange = (
    modelId: string,
    parameterName: string,
    value: string
  ) => {
    setParameterValues((prev) => ({
      ...prev,
      [modelId]: {
        ...(prev[modelId] ?? {}),
        [parameterName]: value,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!dataset) {
      setError("Датасет не найден");
      return;
    }

    if (selectedModelIds.length === 0) {
      setError("Выберите хотя бы одну модель");
      return;
    }

    const parsedHorizon = Number.parseInt(horizon, 10);
    if (Number.isNaN(parsedHorizon) || parsedHorizon <= 0) {
      setError("Горизонт должен быть положительным числом");
      return;
    }

    const perModelParameters: Record<string, Record<string, unknown>> = {};

    for (const model of selectedModels) {
      const parameters = extractModelParameters(model);
      const rawValues = parameterValues[model.id] ?? {};

      for (const parameter of parameters) {
        const raw = (rawValues[parameter.name] ?? "").trim();
        if (parameter.required && !raw) {
          setError(
            `Параметр ${parameter.name} обязателен для модели ${model.displayName}`
          );
          return;
        }
      }

      perModelParameters[model.id] = buildTypedParameters(parameters, rawValues);
    }

    let ensembleConfig: Record<string, unknown> = {};

    if (ensembleMode === "MANUAL_WEIGHTED") {
      if (selectedModelIds.length < 2) {
        setError("Для ручного ансамбля выберите минимум две модели");
        return;
      }

      const weights: Record<string, number> = {};

      for (const modelId of selectedModelIds) {
        const raw = (manualWeights[modelId] ?? "").trim();
        const parsed = Number.parseFloat(raw);

        if (Number.isNaN(parsed)) {
          setError(
            "Для ручного ансамбля нужно задать числовые веса всем выбранным моделям"
          );
          return;
        }

        if (parsed < 0) {
          setError("Вес модели не может быть отрицательным");
          return;
        }

        weights[modelId] = parsed;
      }

      const sum = Object.values(weights).reduce((acc, value) => acc + value, 0);

      if (sum <= 0) {
        setError("Сумма весов ансамбля должна быть больше 0");
        return;
      }

      ensembleConfig = { weights };
    }

    try {
      setSubmitting(true);

      const experiment = await createExperimentRequest(dataset.projectId, {
        name: name.trim(),
        datasetId: dataset.id,
        modelIds: selectedModelIds,
        horizon: parsedHorizon,
        forecastMode,
        decompositionEnabled,
        ensembleEnabled: ensembleMode !== "NONE",
        ensembleMode,
        ensembleConfig,
        parameters: perModelParameters,
      });

      navigate(`/experiments/${experiment.id}`);
    } catch (err) {
      console.error(err);

      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
            err.response?.data?.message ||
            "Не удалось создать эксперимент"
        );
      } else {
        setError("Не удалось создать эксперимент");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container sx={{ mt: 4 }}>
        <Typography>Загрузка...</Typography>
      </Container>
    );
  }

  if (error && !dataset) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  return (
    <Container sx={{ mt: 4, mb: 6 }}>
      <Stack spacing={3}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h4">Создание эксперимента</Typography>
          {dataset && (
            <Typography sx={{ mt: 1 }} color="text.secondary">
              Датасет: {dataset.name}
            </Typography>
          )}
        </Paper>

        <Paper sx={{ p: 3 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={3}>
              <TextField
                label="Название эксперимента"
                value={name}
                onChange={(e) => setName(e.target.value)}
                fullWidth
              />

              <FormControl fullWidth>
                <InputLabel id="models-label">Модели</InputLabel>
                <Select
                  labelId="models-label"
                  multiple
                  value={selectedModelIds}
                  label="Модели"
                  onChange={(e) =>
                    setSelectedModelIds(
                      typeof e.target.value === "string"
                        ? e.target.value.split(",")
                        : e.target.value
                    )
                  }
                  renderValue={(selected) =>
                    models
                      .filter((model) => selected.includes(model.id))
                      .map((model) => model.displayName)
                      .join(", ")
                  }
                >
                  {models.map((model) => (
                    <MenuItem key={model.id} value={model.id}>
                      <Checkbox checked={selectedModelIds.includes(model.id)} />
                      <ListItemText
                        primary={model.displayName}
                        secondary={
                          <Box
                            sx={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: 0.5,
                              mt: 0.5,
                            }}
                          >
                            <Chip label={model.kind} size="small" />
                            <Chip
                              label={model.supportsAsync ? "Async" : "Sync"}
                              size="small"
                            />
                            <Chip
                              label={
                                model.supportsExogenous
                                  ? "Exogenous"
                                  : "Univariate"
                              }
                              size="small"
                            />
                          </Box>
                        }
                      />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <TextField
                label="Горизонт прогноза"
                type="number"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value)}
                fullWidth
              />

              <FormControl fullWidth>
                <InputLabel id="forecast-mode-label">Режим прогноза</InputLabel>
                <Select
                  labelId="forecast-mode-label"
                  value={forecastMode}
                  label="Режим прогноза"
                  onChange={(e) =>
                    setForecastMode(
                      e.target.value as "IN_SAMPLE" | "OUT_OF_SAMPLE"
                    )
                  }
                >
                  <MenuItem value="OUT_OF_SAMPLE">Вневыборочный</MenuItem>
                  <MenuItem value="IN_SAMPLE">Внутривыборочный</MenuItem>
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Checkbox
                    checked={decompositionEnabled}
                    onChange={(e) => setDecompositionEnabled(e.target.checked)}
                  />
                }
                label="Использовать декомпозицию ряда"
              />

              <FormControl fullWidth>
                <InputLabel id="ensemble-mode-label">Режим ансамбля</InputLabel>
                <Select
                  labelId="ensemble-mode-label"
                  value={ensembleMode}
                  label="Режим ансамбля"
                  onChange={(e) =>
                    setEnsembleMode(e.target.value as EnsembleMode)
                  }
                >
                  <MenuItem value="NONE">Без ансамбля</MenuItem>
                  <MenuItem value="MEAN">Среднее по моделям</MenuItem>
                  <MenuItem value="MANUAL_WEIGHTED">Ручные веса</MenuItem>
                </Select>
              </FormControl>

              {ensembleMode === "MANUAL_WEIGHTED" && selectedModels.length > 0 && (
                <Paper variant="outlined" sx={{ p: 2 }}>
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    Веса ансамбля
                  </Typography>

                  <Stack spacing={2}>
                    {selectedModels.map((model) => (
                      <TextField
                        key={model.id}
                        label={`Вес для ${model.displayName}`}
                        value={manualWeights[model.id] ?? ""}
                        onChange={(e) =>
                          setManualWeights((prev) => ({
                            ...prev,
                            [model.id]: e.target.value,
                          }))
                        }
                        fullWidth
                      />
                    ))}
                  </Stack>
                </Paper>
              )}

              {selectedModels.map((model) => {
                const modelParameters = extractModelParameters(model);

                return (
                  <Paper key={model.id} variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      Параметры модели: {model.displayName}
                    </Typography>

                    {modelParameters.length === 0 ? (
                      <Typography color="text.secondary">
                        Для этой модели нет настраиваемых параметров.
                      </Typography>
                    ) : (
                      <Stack spacing={2}>
                        {modelParameters.map((parameter) => {
                          const currentValue =
                            parameterValues[model.id]?.[parameter.name] ?? "";

                          if (parameter.type === "boolean") {
                            return (
                              <FormControl
                                fullWidth
                                key={`${model.id}-${parameter.name}`}
                              >
                                <InputLabel
                                  id={`${model.id}-${parameter.name}-label`}
                                >
                                  {parameter.name}
                                </InputLabel>
                                <Select
                                  labelId={`${model.id}-${parameter.name}-label`}
                                  value={currentValue}
                                  label={parameter.name}
                                  onChange={(e) =>
                                    handleParameterChange(
                                      model.id,
                                      parameter.name,
                                      e.target.value
                                    )
                                  }
                                >
                                  <MenuItem value="true">true</MenuItem>
                                  <MenuItem value="false">false</MenuItem>
                                </Select>
                              </FormControl>
                            );
                          }

                          return (
                            <TextField
                              key={`${model.id}-${parameter.name}`}
                              label={parameter.name}
                              value={currentValue}
                              onChange={(e) =>
                                handleParameterChange(
                                  model.id,
                                  parameter.name,
                                  e.target.value
                                )
                              }
                              helperText={parameter.description ?? ""}
                              fullWidth
                            />
                          );
                        })}
                      </Stack>
                    )}
                  </Paper>
                );
              })}

              <Box sx={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
                {dataset && (
                  <Button
                    variant="outlined"
                    onClick={() => navigate(`/datasets/${dataset.id}`)}
                  >
                    Отмена
                  </Button>
                )}

                <Button type="submit" variant="contained" disabled={submitting}>
                  {submitting ? "Запуск..." : "Запустить эксперимент"}
                </Button>
              </Box>
            </Stack>
          </Box>
        </Paper>
      </Stack>
    </Container>
  );
}
