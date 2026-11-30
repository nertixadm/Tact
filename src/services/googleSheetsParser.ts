import { DataBaseScheduleItem } from "../types/models";
import * as FileSystem from "expo-file-system/legacy";
import * as XLSX from "xlsx";
import { dbService } from "./dataBaseServices";
import { loadAppSettings } from "../utils/settingsManager";
import {
  extractGoogleSheetsInfo,
  getDownloadUrl,
  isGoogleSheetsUrl,
} from "../utils/utils";

const fileUri = FileSystem.cacheDirectory + "schedule.xlsx";

const DAY_RANGES: { day: number; startRow: number; endRow: number }[] = [
  { day: 1, startRow: 5, endRow: 14 }, // понедельник
  { day: 2, startRow: 15, endRow: 24 }, // вторник
  { day: 3, startRow: 25, endRow: 34 }, // среда
  { day: 4, startRow: 35, endRow: 44 }, // четверг
  { day: 5, startRow: 45, endRow: 54 }, // пятница
  { day: 6, startRow: 55, endRow: 60 }, // суббота
];

interface ColumnCell {
  row: number;
  text: string;
  isMerged: boolean;
}

// Кэш распарсенного листа книги: файл читается с диска не более одного раза
// на скачанный файл. Инвалидируется в downloadScheduleFile().
let cachedWorksheet: XLSX.WorkSheet | null = null;

// Промис текущего обновления: повторный вызов updateSchedulesDatabase,
// пока идёт загрузка/парсинг, возвращает тот же промис и не качает файл заново
let updateInFlight: Promise<void> | null = null;

export function updateSchedulesDatabase(): Promise<void> {
  if (updateInFlight) {
    return updateInFlight;
  }

  updateInFlight = (async () => {
    await downloadScheduleFile();
    const settings = await loadAppSettings();
    const group = settings.group ?? "Нету";
    const letter = await findColumnLetterByValue(group);

    if (!letter) {
      throw new Error(
        `Группа «${group}» не найдена в таблице. Проверьте название группы и ссылку.`,
      );
    }

    await getLessonsFromXlsx(letter);
  })().finally(() => {
    updateInFlight = null;
  });

  return updateInFlight;
}

const checkFileExists = async (): Promise<boolean> => {
  try {
    return (await FileSystem.getInfoAsync(fileUri)).exists;
  } catch {
    return false;
  }
};

// Возвращает первый лист книги, читая файл с диска только при пустом кэше
async function getWorksheet(): Promise<XLSX.WorkSheet> {
  if (cachedWorksheet) {
    return cachedWorksheet;
  }

  if (!(await checkFileExists())) {
    await downloadScheduleFile();
  }

  const fileContent = await FileSystem.readAsStringAsync(fileUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const workbook = XLSX.read(fileContent, { type: "base64" });
  const firstSheetName = workbook.SheetNames[0];
  cachedWorksheet = workbook.Sheets[firstSheetName];
  return cachedWorksheet;
}

export const getRowDataFromXlsx = async (
  rowIndex: number = 3,
  startCol: number = 2,
  endCol: number = 32,
): Promise<string[]> => {
  try {
    const worksheet = await getWorksheet();
    const data: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    if (!data || data.length <= rowIndex) {
      console.warn(`Строка с индексом ${rowIndex} отсутствует`);
      return [];
    }

    const row = data[rowIndex] || [];
    return row
      .slice(startCol, endCol)
      .map((cell) => String(cell).trim())
      .filter((cell) => cell !== "");
  } catch (error) {
    console.error("Ошибка получения строки из XLSX:", error);
    throw error;
  }
};

export function parseLesson(rawText: string) {
  const parts = rawText
    .split(/\n|\s{3,}/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (!parts.length) return { subject: "Нету пары", teacher: "", room: "" };

  const subject = parts[0];

  const isRoom = (p: string) => /(каб|\d+|зал|спортзал|бассейн|стадион|актов)/i.test(p);

  const rooms = parts.slice(1).filter(isRoom);
  const teachers = parts.slice(1).filter((p) => !isRoom(p));

  return {
    subject,
    teacher: teachers.join(", "),
    room: rooms.join(", "),
  };
}

async function getLessonsFromXlsx(letter: string) {
  const dataFromXlsx = await parseVerticalColumn(letter);

  const dataForDataBase: Omit<DataBaseScheduleItem, "id">[] = [];

  // Общий код добавления записи. День недели и номер пары всегда считаются
  // по верхней ячейке пары (пары не пересекают границы дней),
  // а текст берётся из нужной ячейки
  const pushLesson = (
    cell: ColumnCell,
    text: string,
    weekType: DataBaseScheduleItem["week_type"],
  ) => {
    const weekOfDay = DAY_RANGES.find(
      (range) => cell.row >= range.startRow && cell.row <= range.endRow,
    )!;
    const lesson_number = Math.floor((cell.row - weekOfDay.startRow) / 2) + 1;

    const { subject, teacher, room } = parseLesson(text);

    dataForDataBase.push({
      subject,
      teacher,
      room,
      day_of_week: weekOfDay ? weekOfDay.day : -1,
      lesson_number,
      week_type: weekType,
    });
  };

  for (let i = 0; i < dataFromXlsx.length; i += 2) {
    const currentCell = dataFromXlsx[i];
    const nextCell = dataFromXlsx[i + 1];

    if (currentCell) {
      pushLesson(
        currentCell,
        currentCell.text,
        currentCell.isMerged ? "both" : "upper",
      );
    }

    // Текущее поведение сохранено: объединённая ячейка не даёт записи
    // нижней недели, а день/номер пары считаются по currentCell.row
    if (nextCell && !currentCell.isMerged) {
      pushLesson(
        currentCell,
        nextCell.text,
        currentCell.isMerged ? "both" : "lower",
      );
    }
  }

  await dbService.replaceLessons(dataForDataBase);
}

function columnIndexToLetter(index: number): string {
  let letter = "";
  while (index >= 0) {
    letter = String.fromCharCode((index % 26) + 65) + letter;
    index = Math.floor(index / 26) - 1;
  }
  return letter;
}

export const findColumnLetterByValue = async (
  searchValue: string,
  caseSensitive: boolean = false,
  rangeStart: number = 0,
  rangeEnd?: number,
): Promise<string | null> => {
  try {
    if (!searchValue || !searchValue.trim()) {
      console.warn("Параметр поиска пуст");
      return null;
    }

    const worksheet = await getWorksheet();
    const data: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

    if (!data || data.length < 4) {
      console.warn("Строка 4 отсутствует в таблице");
      return null;
    }

    const fourthRow = data[3] || [];

    const start = Math.max(0, rangeStart);
    const end =
      rangeEnd !== undefined
        ? Math.min(rangeEnd, fourthRow.length)
        : fourthRow.length;
    const searchSlice = fourthRow.slice(start, end);

    const indexInSlice = searchSlice.findIndex((cell) => {
      const cellStr = String(cell).trim();
      const searchStr = searchValue.trim();
      return caseSensitive
        ? cellStr === searchStr
        : cellStr.toLowerCase() === searchStr.toLowerCase();
    });

    if (indexInSlice === -1) {
      return null;
    }

    const globalIndex = start + indexInSlice;
    const columnLetter = columnIndexToLetter(globalIndex);
    return columnLetter;
  } catch (error) {
    console.error("Ошибка поиска колонки в XLSX:", error);
    throw error;
  }
};

async function parseVerticalColumn(targetLetter: string): Promise<ColumnCell[]> {
  try {
    const worksheet = await getWorksheet();

    const result: ColumnCell[] = [];
    const merges = worksheet["!merges"] || [];
    const targetColIndex = XLSX.utils.decode_col(targetLetter);

    const startRowIndex = 4;
    const endRowIndex = 59;

    for (let r = startRowIndex; r <= endRowIndex; r++) {
      const cellAddress = XLSX.utils.encode_cell({ r: r, c: targetColIndex });
      const cell = worksheet[cellAddress];
      const cellText =
        cell && cell.v !== undefined ? String(cell.v).trim() : "";

      let isMerged = false;
      for (const merge of merges) {
        if (targetColIndex === merge.s.c && r >= merge.s.r && r <= merge.e.r) {
          isMerged = true;
          break;
        }
      }

      result.push({
        row: r + 1,
        text: cellText,
        isMerged: isMerged,
      });
    }

    return result;
  } catch (error) {
    console.error("Ошибка парсинга:", error);
    throw error;
  }
}

async function downloadScheduleFile(): Promise<string> {
  const settings = await loadAppSettings();

  if (!isGoogleSheetsUrl(settings.url)) {
    throw new Error(
      "Ссылка не похожа на Google-таблицу. Ожидается адрес вида docs.google.com/spreadsheets/d/...",
    );
  }

  const { id, gid } = extractGoogleSheetsInfo(settings.url);

  if (id == null) {
    throw new Error(
      "Ссылка на таблицу не распознана. Ожидается адрес вида docs.google.com/spreadsheets/d/...",
    );
  }

  // gid передаём в ссылку экспорта, чтобы выгрузился именно нужный лист
  const url = getDownloadUrl(id, gid);
  const downloadResult = await FileSystem.downloadAsync(url, fileUri);
  if (downloadResult.status !== 200) {
    throw new Error(`Ошибка скачивания: статус ${downloadResult.status}`);
  }

  // Новый файл — кэш распарсенной книги больше неактуален
  cachedWorksheet = null;

  return downloadResult.uri;
}
