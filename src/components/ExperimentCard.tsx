import { Box, Button, Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import type { ExperimentResponse } from "../types/experiment";

type Props = {
  experiment: ExperimentResponse;
};

export default function ExperimentCard({ experiment }: Props) {
  const statusColor =
    experiment.status === "COMPLETED"
      ? "success"
      : experiment.status === "FAILED"
      ? "error"
      : experiment.status === "RUNNING"
      ? "info"
      : "warning";

  return (
    <Card variant="outlined">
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
            <Typography variant="h6">{experiment.name}</Typography>

            <Stack
              direction="row"
              spacing={1}
              sx={{ mt: 1, flexWrap: "wrap", rowGap: 1 }}
            >
              <Chip label={`Статус: ${experiment.status}`} color={statusColor} size="small" />
              <Chip label={`Горизонт: ${experiment.horizon}`} size="small" />
              <Chip label={`Режим: ${experiment.forecastMode}`} size="small" />
              <Chip
                label={experiment.decompositionEnabled ? "С декомпозицией" : "Без декомпозиции"}
                size="small"
              />
              <Chip
                label={experiment.ensembleEnabled ? "Ансамбль" : "Одиночная модель"}
                size="small"
              />
            </Stack>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Создан: {new Date(experiment.createdAt).toLocaleString()}
            </Typography>
          </Box>

          <Button
            variant="outlined"
            component={Link}
            to={`/experiments/${experiment.id}`}
          >
            Открыть
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}
