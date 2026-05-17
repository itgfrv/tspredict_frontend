import { useRef, useState } from "react";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import {
  Brush,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Box, Button, Stack, Typography } from "@mui/material";

type ChartPoint = {
  timestamp: string;
  train?: number | null;
  actual?: number | null;
  forecast?: number | null;
};

type Props = {
  data: ChartPoint[];
};

const DOWNLOAD_SCALE = 2;

function formatNumber(value: unknown): string {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—";
  }

  return value.toFixed(4);
}

export default function ExperimentResultChart({ data }: Props) {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    const chartElement = chartRef.current;
    const svgElement = chartElement?.querySelector("svg.recharts-surface");
    if (!chartElement || !svgElement) return;

    setIsDownloading(true);

    try {
      const bounds = chartElement.getBoundingClientRect();
      const svgWidth =
        Math.round(bounds.width) ||
        Number(svgElement.getAttribute("width")) ||
        1200;
      const svgHeight =
        Math.round(bounds.height) ||
        Number(svgElement.getAttribute("height")) ||
        420;

      const svgClone = svgElement.cloneNode(true) as SVGElement;
      svgClone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      svgClone.setAttribute("width", String(svgWidth));
      svgClone.setAttribute("height", String(svgHeight));
      svgClone.setAttribute("viewBox", `0 0 ${svgWidth} ${svgHeight}`);
      svgClone.setAttribute(
        "style",
        `width:${svgWidth}px;height:${svgHeight}px;background:#ffffff;font-family:Arial,sans-serif;`
      );

      const background = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "rect"
      );
      background.setAttribute("x", "0");
      background.setAttribute("y", "0");
      background.setAttribute("width", String(svgWidth));
      background.setAttribute("height", String(svgHeight));
      background.setAttribute("fill", "#ffffff");
      svgClone.insertBefore(background, svgClone.firstChild);

      const serializedSvg = new XMLSerializer().serializeToString(svgClone);
      const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
        serializedSvg
      )}`;

      const image = new Image();
      image.decoding = "async";

      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Не удалось подготовить изображение графика"));
        image.src = svgUrl;
      });

      const canvas = document.createElement("canvas");
      canvas.width = svgWidth * DOWNLOAD_SCALE;
      canvas.height = svgHeight * DOWNLOAD_SCALE;

      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Canvas недоступен");
      }

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.scale(DOWNLOAD_SCALE, DOWNLOAD_SCALE);
      context.drawImage(image, 0, 0, svgWidth, svgHeight);

      const pngBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Не удалось создать PNG"));
          }
        }, "image/png");
      });

      const imageUrl = URL.createObjectURL(pngBlob);
      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = `forecast-chart-${new Date().toISOString().slice(0, 10)}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(imageUrl);
    } catch (error) {
      console.error("Failed to download chart image", error);
    } finally {
      setIsDownloading(false);
    }
  };

  if (!data.length) {
    return (
      <Box
        sx={{
          height: 420,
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

  const values = data.flatMap((row) =>
    [row.train, row.actual, row.forecast].filter(
      (value): value is number => typeof value === "number"
    )
  );

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;
  const padding = range > 0 ? range * 0.15 : 5;

  const yMin = Math.floor(min - padding);
  const yMax = Math.ceil(max + padding);

  return (
    <Stack spacing={1.5}>
      <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<DownloadRoundedIcon />}
          onClick={handleDownload}
          disabled={isDownloading}
        >
          Скачать PNG
        </Button>
      </Box>

      <Box ref={chartRef} sx={{ width: "100%", height: 420 }}>
        <ResponsiveContainer>
          <LineChart
            data={data}
            margin={{ top: 16, right: 24, left: 8, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis
              dataKey="timestamp"
              minTickGap={20}
              tick={{ fontSize: 12 }}
            />

            <YAxis
              type="number"
              domain={[yMin, yMax]}
              allowDataOverflow={false}
              tick={{ fontSize: 12 }}
            />

            <Tooltip formatter={(value) => formatNumber(value)} />

            <Legend />

            <Line
              type="linear"
              dataKey="train"
              name="Train"
              stroke="#1976d2"
              strokeWidth={2}
              dot={false}
              connectNulls
              isAnimationActive={false}
            />

            <Line
              type="linear"
              dataKey="actual"
              name="Actual"
              stroke="#2e7d32"
              strokeWidth={3}
              dot={{ r: 2, strokeWidth: 1 }}
              activeDot={{ r: 5 }}
              connectNulls
              isAnimationActive={false}
            />

            <Line
              type="linear"
              dataKey="forecast"
              name="Forecast"
              stroke="#d32f2f"
              strokeWidth={3}
              dot={{ r: 2, strokeWidth: 1 }}
              activeDot={{ r: 5 }}
              connectNulls
              isAnimationActive={false}
            />

            <Brush dataKey="timestamp" height={24} />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Stack>
  );
}
