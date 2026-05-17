import { useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Container,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { uploadDatasetRequest } from "../api/datasetApi";

type CellValue = string | number | boolean | null;
type DataOrientation = "VERTICAL" | "HORIZONTAL";

type SheetData = {
  rows: CellValue[][];
};

type WorkbookPreview = Record<string, SheetData>;

const PREVIEW_ROW_LIMIT = 12;
const PREVIEW_COLUMN_LIMIT = 12;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

function getDisplayValue(cell: XLSX.CellObject | undefined): CellValue {
  if (!cell) return null;

  if (cell.w !== undefined && cell.w !== null && String(cell.w).trim() !== "") {
    return String(cell.w);
  }

  if (cell.v === undefined || cell.v === null) {
    return null;
  }

  if (
    typeof cell.v === "string" ||
    typeof cell.v === "number" ||
    typeof cell.v === "boolean"
  ) {
    return cell.v;
  }

  return String(cell.v);
}

function extractSheetRows(worksheet: XLSX.WorkSheet): CellValue[][] {
  const ref = worksheet["!ref"];
  if (!ref) return [];

  const range = XLSX.utils.decode_range(ref);
  const result: CellValue[][] = [];

  for (let r = range.s.r; r <= range.e.r; r++) {
    const row: CellValue[] = [];

    for (let c = range.s.c; c <= range.e.c; c++) {
      const address = XLSX.utils.encode_cell({ r, c });
      const cell = worksheet[address];
      row.push(getDisplayValue(cell));
    }

    const hasAnyValue = row.some(
      (value) => value !== null && String(value).trim() !== ""
    );

    if (hasAnyValue) {
      result.push(row);
    }
  }

  return result;
}

function getColumnLabels(rows: CellValue[][]): string[] {
  const maxColumns = rows.reduce((max, row) => Math.max(max, row.length), 0);

  return Array.from({ length: maxColumns }, (_, index) => {
    const headerCandidate = rows[0]?.[index];

    if (
      headerCandidate !== null &&
      headerCandidate !== undefined &&
      String(headerCandidate).trim() !== ""
    ) {
      return String(headerCandidate);
    }

    return `column_${index + 1}`;
  });
}

function getRowLabel(row: CellValue[], index: number): string {
  const firstNonEmpty = row.find(
    (cell) => cell !== null && String(cell).trim() !== ""
  );

  if (firstNonEmpty !== undefined) {
    return `${index}: ${String(firstNonEmpty)}`;
  }

  return `${index}: <пустая строка>`;
}

export default function DatasetUploadPage() {
  const navigate = useNavigate();
  const { projectId } = useParams();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [datasetName, setDatasetName] = useState("");
  const [frequency, setFrequency] = useState("MONTH");

  const [fileName, setFileName] = useState("");
  const [workbookPreview, setWorkbookPreview] = useState<WorkbookPreview>({});
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState("");
  const [orientation, setOrientation] = useState<DataOrientation>("VERTICAL");

  const [dateColumn, setDateColumn] = useState("");
  const [valueColumn, setValueColumn] = useState("");
  const [exogenousColumns, setExogenousColumns] = useState<string[]>([]);

  const [dateRowIndex, setDateRowIndex] = useState<number>(0);
  const [valueRowIndex, setValueRowIndex] = useState<number>(1);
  const [exogenousRowIndexes, setExogenousRowIndexes] = useState<number[]>([]);

  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentSheet = useMemo(() => {
    if (!selectedSheet) return null;
    return workbookPreview[selectedSheet] ?? null;
  }, [selectedSheet, workbookPreview]);

  const columnLabels = useMemo(() => {
    if (!currentSheet) return [];
    return getColumnLabels(currentSheet.rows);
  }, [currentSheet]);

  const rowLabels = useMemo(() => {
    if (!currentSheet) return [];
    return currentSheet.rows.map((row, index) => ({
      value: index,
      label: getRowLabel(row, index),
    }));
  }, [currentSheet]);

  const previewRows = useMemo(() => {
    if (!currentSheet) return [];
    return currentSheet.rows.slice(0, PREVIEW_ROW_LIMIT);
  }, [currentSheet]);

  const previewColumnLabels = useMemo(() => {
    return columnLabels.slice(0, PREVIEW_COLUMN_LIMIT);
  }, [columnLabels]);

  const exogenousColumnOptions = useMemo(() => {
    return columnLabels.filter(
      (column) => column !== dateColumn && column !== valueColumn
    );
  }, [columnLabels, dateColumn, valueColumn]);

  const exogenousRowOptions = useMemo(() => {
    return rowLabels.filter(
      (row) => row.value !== dateRowIndex && row.value !== valueRowIndex
    );
  }, [rowLabels, dateRowIndex, valueRowIndex]);

  useEffect(() => {
    if (!currentSheet) return;

    if (orientation === "VERTICAL") {
      const firstColumns = columnLabels;
      setDateColumn(firstColumns[0] ?? "");
      setValueColumn(firstColumns[1] ?? firstColumns[0] ?? "");
      setExogenousColumns([]);
    } else {
      setDateRowIndex(0);
      setValueRowIndex(currentSheet.rows.length > 1 ? 1 : 0);
      setExogenousRowIndexes([]);
    }
  }, [selectedSheet, orientation, currentSheet, columnLabels]);

  useEffect(() => {
    setExogenousColumns((prev) =>
      prev.filter(
        (column) =>
          columnLabels.includes(column) &&
          column !== dateColumn &&
          column !== valueColumn
      )
    );
  }, [columnLabels, dateColumn, valueColumn]);

  useEffect(() => {
    setExogenousRowIndexes((prev) =>
      prev.filter(
        (rowIndex) =>
          rowLabels.some((row) => row.value === rowIndex) &&
          rowIndex !== dateRowIndex &&
          rowIndex !== valueRowIndex
      )
    );
  }, [rowLabels, dateRowIndex, valueRowIndex]);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSubmitError("");

    if (
      !file.name.toLowerCase().endsWith(".xlsx") &&
      !file.name.toLowerCase().endsWith(".xls")
    ) {
      setError("Можно загружать только Excel-файлы (.xlsx, .xls)");
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError("Файл слишком большой. Максимальный размер — 5 МБ");
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);

    if (!datasetName.trim()) {
      const baseName = file.name.replace(/\.[^.]+$/, "");
      setDatasetName(baseName);
    }

    try {
      const buffer = await file.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: true,
        cellText: true,
      });

      const nextSheetNames = workbook.SheetNames;
      const nextPreview: WorkbookPreview = {};

      for (const sheetName of nextSheetNames) {
        const worksheet = workbook.Sheets[sheetName];
        const rows = extractSheetRows(worksheet);

        nextPreview[sheetName] = {
          rows,
        };
      }

      setWorkbookPreview(nextPreview);
      setSheetNames(nextSheetNames);

      const firstSheet = nextSheetNames[0] ?? "";
      setSelectedSheet(firstSheet);
      setOrientation("VERTICAL");
    } catch (e) {
      console.error(e);
      setError("Не удалось прочитать Excel-файл");
      setSelectedFile(null);
      setWorkbookPreview({});
      setSheetNames([]);
      setSelectedSheet("");
      setDateColumn("");
      setValueColumn("");
      setExogenousColumns([]);
      setDateRowIndex(0);
      setValueRowIndex(1);
      setExogenousRowIndexes([]);
    }
  };

  const handleSheetChange = (sheet: string) => {
    setSelectedSheet(sheet);
  };

  const handleExogenousColumnsChange = (value: string | string[]) => {
    const selected = typeof value === "string" ? value.split(",") : value;
    setExogenousColumns(
      selected.filter(
        (column) =>
          columnLabels.includes(column) &&
          column !== dateColumn &&
          column !== valueColumn
      )
    );
  };

  const handleExogenousRowsChange = (value: string | string[]) => {
    const selected = typeof value === "string" ? value.split(",") : value;
    setExogenousRowIndexes(
      selected
        .map((rowIndex) => Number(rowIndex))
        .filter(
          (rowIndex) =>
            Number.isInteger(rowIndex) &&
            rowLabels.some((row) => row.value === rowIndex) &&
            rowIndex !== dateRowIndex &&
            rowIndex !== valueRowIndex
        )
    );
  };

  const handleSubmit = async () => {
    if (!projectId) {
      setSubmitError("Не найден projectId");
      return;
    }

    if (!selectedFile) {
      setSubmitError("Сначала выберите Excel-файл");
      return;
    }

    if (!datasetName.trim()) {
      setSubmitError("Введите название датасета");
      return;
    }

    if (!selectedSheet) {
      setSubmitError("Выберите лист");
      return;
    }

    if (orientation === "VERTICAL") {
      if (!dateColumn || !valueColumn) {
        setSubmitError("Выберите колонку даты и колонку значения");
        return;
      }
    }

    if (orientation === "HORIZONTAL") {
      if (dateRowIndex === valueRowIndex) {
        setSubmitError("Строка даты и строка значения не должны совпадать");
        return;
      }
    }

    setSubmitError("");
    setIsSubmitting(true);

    try {
      await uploadDatasetRequest({
        projectId,
        file: selectedFile,
        name: datasetName.trim(),
        sheetName: selectedSheet,
        orientation,
        frequency,
        dateColumnName: orientation === "VERTICAL" ? dateColumn : undefined,
        valueColumnName: orientation === "VERTICAL" ? valueColumn : undefined,
        exogenousColumnNames:
          orientation === "VERTICAL" ? exogenousColumns : undefined,
        dateRowIndex: orientation === "HORIZONTAL" ? dateRowIndex : undefined,
        valueRowIndex: orientation === "HORIZONTAL" ? valueRowIndex : undefined,
        exogenousRowIndexes:
          orientation === "HORIZONTAL" ? exogenousRowIndexes : undefined,
      });

      navigate(`/projects/${projectId}`);
    } catch (err) {
      console.error(err);

      if (axios.isAxiosError(err)) {
        setSubmitError(
          err.response?.data?.detail ||
            err.response?.data?.message ||
            "Не удалось загрузить датасет"
        );
      } else {
        setSubmitError("Не удалось загрузить датасет");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isVertical = orientation === "VERTICAL";

  return (
    <Container sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h4" sx={{ mb: 3 }}>
        Загрузка датасета
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {submitError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {submitError}
        </Alert>
      )}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box
          sx={{
            display: "grid",
            gap: 2,
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            alignItems: "center",
          }}
        >
          <TextField
            label="Название датасета"
            value={datasetName}
            onChange={(e) => setDatasetName(e.target.value)}
            fullWidth
          />

          <FormControl fullWidth>
            <InputLabel id="frequency-label">Частота</InputLabel>
            <Select
              labelId="frequency-label"
              value={frequency}
              label="Частота"
              onChange={(e) => setFrequency(e.target.value)}
            >
              <MenuItem value="DAY">DAY</MenuItem>
              <MenuItem value="WEEK">WEEK</MenuItem>
              <MenuItem value="MONTH">MONTH</MenuItem>
              <MenuItem value="QUARTER">QUARTER</MenuItem>
              <MenuItem value="YEAR">YEAR</MenuItem>
            </Select>
          </FormControl>
        </Box>

        <Box sx={{ mt: 3 }}>
          <Button variant="contained" component="label">
            Выбрать Excel-файл
            <input
              hidden
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileChange}
            />
          </Button>

          {fileName && (
            <Typography sx={{ mt: 2 }}>
              Выбран файл: <strong>{fileName}</strong>
            </Typography>
          )}
        </Box>
      </Paper>

      {sheetNames.length > 0 && currentSheet && (
        <>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Box
              sx={{
                display: "grid",
                gap: 2,
                gridTemplateColumns: {
                  xs: "1fr",
                  md: "1fr 1fr 1fr 1fr",
                },
              }}
            >
              <FormControl fullWidth>
                <InputLabel id="sheet-label">Лист</InputLabel>
                <Select
                  labelId="sheet-label"
                  value={selectedSheet}
                  label="Лист"
                  onChange={(e) => handleSheetChange(e.target.value)}
                >
                  {sheetNames.map((sheet) => (
                    <MenuItem key={sheet} value={sheet}>
                      {sheet}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel id="orientation-label">Ориентация данных</InputLabel>
                <Select
                  labelId="orientation-label"
                  value={orientation}
                  label="Ориентация данных"
                  onChange={(e) =>
                    setOrientation(e.target.value as DataOrientation)
                  }
                >
                  <MenuItem value="VERTICAL">По столбцам</MenuItem>
                  <MenuItem value="HORIZONTAL">По строкам</MenuItem>
                </Select>
              </FormControl>

              {isVertical ? (
                <>
                  <FormControl fullWidth>
                    <InputLabel id="date-column-label">Колонка даты</InputLabel>
                    <Select
                      labelId="date-column-label"
                      value={dateColumn}
                      label="Колонка даты"
                      onChange={(e) => setDateColumn(e.target.value)}
                    >
                      {columnLabels.map((column) => (
                        <MenuItem key={column} value={column}>
                          {column}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth>
                    <InputLabel id="value-column-label">
                      Колонка значения
                    </InputLabel>
                    <Select
                      labelId="value-column-label"
                      value={valueColumn}
                      label="Колонка значения"
                      onChange={(e) => setValueColumn(e.target.value)}
                    >
                      {columnLabels.map((column) => (
                        <MenuItem key={column} value={column}>
                          {column}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth>
                    <InputLabel id="exogenous-columns-label">
                      Колонки признаков
                    </InputLabel>
                    <Select
                      labelId="exogenous-columns-label"
                      multiple
                      value={exogenousColumns}
                      label="Колонки признаков"
                      onChange={(e) =>
                        handleExogenousColumnsChange(e.target.value)
                      }
                      renderValue={(selected) =>
                        selected.length ? selected.join(", ") : "Нет"
                      }
                    >
                      {exogenousColumnOptions.map((column) => (
                        <MenuItem key={column} value={column}>
                          <Checkbox
                            checked={exogenousColumns.includes(column)}
                          />
                          <ListItemText primary={column} />
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </>
              ) : (
                <>
                  <FormControl fullWidth>
                    <InputLabel id="date-row-label">Строка даты</InputLabel>
                    <Select
                      labelId="date-row-label"
                      value={String(dateRowIndex)}
                      label="Строка даты"
                      onChange={(e) => setDateRowIndex(Number(e.target.value))}
                    >
                      {rowLabels.map((row) => (
                        <MenuItem key={row.value} value={String(row.value)}>
                          {row.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth>
                    <InputLabel id="value-row-label">
                      Строка значения
                    </InputLabel>
                    <Select
                      labelId="value-row-label"
                      value={String(valueRowIndex)}
                      label="Строка значения"
                      onChange={(e) => setValueRowIndex(Number(e.target.value))}
                    >
                      {rowLabels.map((row) => (
                        <MenuItem key={row.value} value={String(row.value)}>
                          {row.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <FormControl fullWidth>
                    <InputLabel id="exogenous-rows-label">
                      Строки признаков
                    </InputLabel>
                    <Select
                      labelId="exogenous-rows-label"
                      multiple
                      value={exogenousRowIndexes.map(String)}
                      label="Строки признаков"
                      onChange={(e) =>
                        handleExogenousRowsChange(e.target.value)
                      }
                      renderValue={(selected) =>
                        selected.length
                          ? selected
                              .map(
                                (value) =>
                                  rowLabels.find(
                                    (row) => row.value === Number(value)
                                  )?.label ?? value
                              )
                              .join(", ")
                          : "Нет"
                      }
                    >
                      {exogenousRowOptions.map((row) => (
                        <MenuItem key={row.value} value={String(row.value)}>
                          <Checkbox
                            checked={exogenousRowIndexes.includes(row.value)}
                          />
                          <ListItemText primary={row.label} />
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </>
              )}
            </Box>
          </Paper>

          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Предпросмотр данных
            </Typography>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    {previewColumnLabels.map((column, colIndex) => {
                      const isSelectedDateColumn =
                        isVertical && column === dateColumn;
                      const isSelectedValueColumn =
                        isVertical && column === valueColumn;
                      const isSelectedExogenousColumn =
                        isVertical && exogenousColumns.includes(column);

                      return (
                        <TableCell
                          key={`${column}-${colIndex}`}
                          sx={{
                            backgroundColor: isSelectedDateColumn
                              ? "#e3f2fd"
                              : isSelectedValueColumn
                              ? "#f3e5f5"
                              : isSelectedExogenousColumn
                              ? "#e8f5e9"
                              : undefined,
                          }}
                        >
                          <strong>{column}</strong>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {previewRows.map((row, rowIndex) => {
                    const isSelectedDateRow =
                      !isVertical && rowIndex === dateRowIndex;
                    const isSelectedValueRow =
                      !isVertical && rowIndex === valueRowIndex;
                    const isSelectedExogenousRow =
                      !isVertical && exogenousRowIndexes.includes(rowIndex);

                    return (
                      <TableRow
                        key={rowIndex}
                        sx={{
                          backgroundColor: isSelectedDateRow
                            ? "#e3f2fd"
                            : isSelectedValueRow
                            ? "#f3e5f5"
                            : isSelectedExogenousRow
                            ? "#e8f5e9"
                            : undefined,
                        }}
                      >
                        {previewColumnLabels.map((_, colIndex) => (
                          <TableCell key={colIndex}>
                            {row[colIndex] !== null && row[colIndex] !== undefined
                              ? String(row[colIndex])
                              : ""}
                          </TableCell>
                        ))}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            <Box sx={{ mt: 3 }}>
              <Typography>
                <strong>Выбранный лист:</strong> {selectedSheet}
              </Typography>

              <Typography>
                <strong>Ориентация:</strong>{" "}
                {isVertical ? "по столбцам" : "по строкам"}
              </Typography>

              {isVertical ? (
                <>
                  <Typography>
                    <strong>Колонка даты:</strong>{" "}
                    {dateColumn || "не выбрана"}
                  </Typography>
                  <Typography>
                    <strong>Колонка значения:</strong>{" "}
                    {valueColumn || "не выбрана"}
                  </Typography>
                  <Box sx={{ mt: 1 }}>
                    <Typography component="div" sx={{ mb: 1 }}>
                      <strong>Колонки признаков:</strong>
                    </Typography>
                    {exogenousColumns.length > 0 ? (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                        {exogenousColumns.map((column) => (
                          <Chip key={column} label={column} size="small" />
                        ))}
                      </Box>
                    ) : (
                      <Typography color="text.secondary">не выбраны</Typography>
                    )}
                  </Box>
                </>
              ) : (
                <>
                  <Typography>
                    <strong>Строка даты:</strong>{" "}
                    {rowLabels.find((r) => r.value === dateRowIndex)?.label ??
                      "не выбрана"}
                  </Typography>
                  <Typography>
                    <strong>Строка значения:</strong>{" "}
                    {rowLabels.find((r) => r.value === valueRowIndex)?.label ??
                      "не выбрана"}
                  </Typography>
                  <Box sx={{ mt: 1 }}>
                    <Typography component="div" sx={{ mb: 1 }}>
                      <strong>Строки признаков:</strong>
                    </Typography>
                    {exogenousRowIndexes.length > 0 ? (
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                        {exogenousRowIndexes.map((rowIndex) => (
                          <Chip
                            key={rowIndex}
                            label={
                              rowLabels.find((row) => row.value === rowIndex)
                                ?.label ?? rowIndex
                            }
                            size="small"
                          />
                        ))}
                      </Box>
                    ) : (
                      <Typography color="text.secondary">не выбраны</Typography>
                    )}
                  </Box>
                </>
              )}
            </Box>
          </Paper>

          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 2 }}>
            <Button
              variant="outlined"
              onClick={() => navigate(`/projects/${projectId}`)}
            >
              Отмена
            </Button>

            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={isSubmitting || !selectedFile}
            >
              {isSubmitting ? "Загрузка..." : "Подтвердить импорт"}
            </Button>
          </Box>
        </>
      )}
    </Container>
  );
}
