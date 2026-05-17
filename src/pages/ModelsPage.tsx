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
  TextField,
  Typography,
} from "@mui/material";
import axios from "axios";
import { getAllModelsRequest, registerModelRequest } from "../api/modelApi";
import type { ModelRegistryResponse } from "../types/model";

export default function ModelsPage() {
  const [models, setModels] = useState<ModelRegistryResponse[]>([]);
  const [serviceUrl, setServiceUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadModels = async () => {
    try {
      setLoading(true);
      const data = await getAllModelsRequest();
      setModels(data);
    } catch (e) {
      console.error(e);
      setError("Не удалось загрузить список моделей");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModels();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!serviceUrl.trim()) {
      setError("Введите URL сервиса модели");
      return;
    }

    try {
      setSubmitting(true);

      const created = await registerModelRequest({
        serviceUrl: serviceUrl.trim(),
      });

      setSuccessMessage(`Модель ${created.displayName} успешно зарегистрирована`);
      setServiceUrl("");
      await loadModels();
    } catch (err) {
      console.error(err);

      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
            err.response?.data?.message ||
            "Не удалось зарегистрировать модель"
        );
      } else {
        setError("Не удалось зарегистрировать модель");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container sx={{ mt: 4, mb: 6 }}>
      <Stack spacing={3}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h4" sx={{ mb: 2 }}>
            Реестр моделей
          </Typography>

          <Typography color="text.secondary">
            Здесь можно зарегистрировать новый forecasting service по URL.
          </Typography>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Добавить модель
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {successMessage && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {successMessage}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleRegister}
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: { xs: "1fr", md: "1fr auto" },
              alignItems: "start",
            }}
          >
            <TextField
              label="URL сервиса модели"
              placeholder="http://localhost:8001"
              value={serviceUrl}
              onChange={(e) => setServiceUrl(e.target.value)}
              fullWidth
            />

            <Button
              type="submit"
              variant="contained"
              disabled={submitting}
              sx={{ minWidth: 180, height: 56 }}
            >
              {submitting ? "Добавление..." : "Зарегистрировать"}
            </Button>
          </Box>
        </Paper>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h5" sx={{ mb: 2 }}>
            Зарегистрированные модели
          </Typography>

          <Divider sx={{ mb: 3 }} />

          {loading ? (
            <Typography color="text.secondary">Загрузка моделей...</Typography>
          ) : models.length === 0 ? (
            <Alert severity="info">
              Пока нет зарегистрированных моделей.
            </Alert>
          ) : (
            <Stack spacing={2}>
              {models.map((model) => (
                <Card key={model.id} variant="outlined">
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
                        <Typography variant="h6">{model.displayName}</Typography>

                        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                          key: {model.modelKey}
                        </Typography>

                        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                          URL: {model.serviceUrl}
                        </Typography>

                        {model.description && (
                          <Typography sx={{ mt: 1 }}>
                            {model.description}
                          </Typography>
                        )}

                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                          Добавлена: {new Date(model.createdAt).toLocaleString()}
                        </Typography>
                      </Box>

                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ flexWrap: "wrap", rowGap: 1 }}
                      >
                        <Chip label={`Тип: ${model.kind}`} size="small" />
                        <Chip
                          label={model.enabled ? "Включена" : "Выключена"}
                          color={model.enabled ? "success" : "default"}
                          size="small"
                        />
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
                      </Stack>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </Stack>
          )}
        </Paper>
      </Stack>
    </Container>
  );
}
