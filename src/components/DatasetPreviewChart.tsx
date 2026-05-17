import { useMemo, useState } from "react";
import {
  Brush,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Box, Checkbox, FormControlLabel, Stack, Typography } from "@mui/material";

type ChartPoint = {
  timestamp: string;
  value: number;
  exogenous?: Record<string, number>;
};

type Props = {
  data: ChartPoint[];
  targetSeriesName?: string | null;
  exogenousSeriesNames?: string[];
};

const EXOGENOUS_COLORS = [
  "#2e7d32",
  "#ed6c02",
  "#9c27b0",
  "#00838f",
  "#6d4c41",
  "#c2185b",
];

export default function DatasetPreviewChart({
  data,
  targetSeriesName,
  exogenousSeriesNames = [],
}: Props) {
  const [selectedExogenousNames, setSelectedExogenousNames] = useState<string[]>(
    []
  );

  const visibleExogenousNames = useMemo(() => {
    return selectedExogenousNames.filter((name) =>
      exogenousSeriesNames.includes(name)
    );
  }, [exogenousSeriesNames, selectedExogenousNames]);

  const chartData = useMemo(() => {
    return data.map((point) => {
      const row: Record<string, string | number | null> = {
        timestamp: point.timestamp,
        value: point.value,
      };

      visibleExogenousNames.forEach((name) => {
        row[`exogenous:${name}`] = point.exogenous?.[name] ?? null;
      });

      return row;
    });
  }, [data, visibleExogenousNames]);

  const visibleValues = useMemo(() => {
    return data.flatMap((point) => {
      const values: number[] = [point.value];

      visibleExogenousNames.forEach((name) => {
        const value = point.exogenous?.[name];
        if (typeof value === "number") {
          values.push(value);
        }
      });

      return values;
    });
  }, [data, visibleExogenousNames]);

  if (!data.length) {
    return (
      <Box
        sx={{
          height: 320,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "1px dashed #ccc",
          borderRadius: 2,
        }}
      >
        <Typography color="text.secondary">
          Нет данных для отображения
        </Typography>
      </Box>
    );
  }

  const dataMin = Math.min(...visibleValues);
  const dataMax = Math.max(...visibleValues);

  const yMin = Math.floor(dataMin - 5);
  const yMax = Math.ceil(dataMax + 5);

  return (
    <Stack spacing={2}>
      {exogenousSeriesNames.length > 0 && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {exogenousSeriesNames.map((name) => (
            <FormControlLabel
              key={name}
              control={
                <Checkbox
                  checked={selectedExogenousNames.includes(name)}
                  onChange={(event) => {
                    setSelectedExogenousNames((prev) =>
                      event.target.checked
                        ? [...prev, name]
                        : prev.filter((item) => item !== name)
                    );
                  }}
                />
              }
              label={name}
            />
          ))}
        </Box>
      )}

      <Box sx={{ width: "100%", height: 360 }}>
        <ResponsiveContainer>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="timestamp" minTickGap={20} />

            <YAxis
              type="number"
              domain={[yMin, yMax]}
              allowDataOverflow={false}
            />

            <Tooltip />
            <Legend />

            <ReferenceLine y={100} strokeDasharray="4 4" />

            <Line
              type="monotone"
              dataKey="value"
              name={targetSeriesName ?? "Target"}
              stroke="#1976d2"
              strokeWidth={2}
              dot={false}
            />

            {visibleExogenousNames.map((name, index) => (
              <Line
                key={name}
                type="monotone"
                dataKey={`exogenous:${name}`}
                name={name}
                stroke={EXOGENOUS_COLORS[index % EXOGENOUS_COLORS.length]}
                strokeWidth={2}
                dot={false}
              />
            ))}

            <Brush dataKey="timestamp" height={24} />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Stack>
  );
}
