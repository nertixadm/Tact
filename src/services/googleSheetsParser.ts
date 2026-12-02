import { DataBaseScheduleItem, Settings } from "../types/models";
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
const temporaryFileUri = FileSystem.cacheDirectory + "schedule.xlsx.tmp";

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

export function validateImportedLessons(
  lessons: Omit<DataBaseScheduleItem, "id">[],
): void {
  const validLessons = lessons.filter((lesson) => {
    const subject = lesson.subject.trim().toLowerCase();
    return subject !== "" && subject !== "нету пары" && subject !== "нет пары";
  });

  if (validLessons.length === 0) {
    throw new Error(
      "Расписание получилось пустым — вероятно, изменился формат таблицы. Прежние данные сохранены.",
    );
  }

  for (const lesson of validLessons) {
    if (
      lesson.day_of_week < 1 ||
      lesson.day_of_week > 6 ||
      lesson.lesson_number < 1 ||
      lesson.lesson_number > 5 ||
      !["both", "upper", "lower"].includes(lesson.week_type)
    ) {
      throw new Error(
        "Расписание содержит неподдерживаемые номера дня, пары или недели. Прежние данные сохранены.",
      );
    }
  }
}

export function updateSchedulesDatabase(
  settingsOverride?: Settings,
): Promise<void> {
  if (updateInFlight) {
    return updateInFlight;
  }

  updateInFlight = (async () => {
    await downloadScheduleFile(settingsOverride);
    const settings = settingsOverride ?? (await loadAppSettings());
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
  if (!firstSheetName || !workbook.Sheets[firstSheetName]) {
    throw new Error("Файл XLSX не содержит доступного листа расписания.");
  }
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

const cleanPart = (value: string): string =>
  value
    .replace(/\s+/g, " ")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .trim();

const isRoom = (value: string): boolean => {
  const trimmed = value.trim();

  // «каб. 310», «лаборатория 12», «аудитория 5», «спортзал».
  if (
    /(каб(?:инет)?|лаб(?:оратор\w*)?|ауд(?:итор\w*)?|спортзал|бассейн|стадион|актов\w*)\s*\.?\s*\d/i.test(
      trimmed,
    )
  ) {
    return true;
  }
  if (
    /(^|[\s,.])(зал|спортзал|бассейн|стадион|актов\w*)([\s,.]|$)/i.test(
      trimmed,
    )
  ) {
    return true;
  }

  // Корпус: «2к», «2 к.». Кабинет без подписи: «315», «419а».
  if (/^\d+\s*к(?:орп)?\.?$/i.test(trimmed)) {
    return true;
  }

  return /^\d+[а-я]?(?:\s*[,/]\s*\d+[а-я]?)*$/i.test(trimmed);
};

// Фамилия и инициалы: «Козлова М.А.», «Дзен И. С.», «Иванова-Петрова А.А.».
// В таблице встречаются опечатки: «Прочуханов.Д.Е.», «Грудинов А.Г..»,
// «Токаренко.И.А.». Поэтому перед проверкой приводим пунктуацию к виду
// «Фамилия И.О.».
const TEACHER_NAME_RE =
  /^[А-ЯЁ][а-яё]+(?:-[А-ЯЁ][а-яё]+)?\.?\s*[А-ЯЁ]\.\s*[А-ЯЁ]\.?$/;

function normalizeTeacherPunctuation(value: string): string {
  return cleanPart(value)
    .replace(/\.{2,}/g, ".")
    .replace(/([а-яё])\.([А-ЯЁ])/g, "$1. $2")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeTeacherName(value: string): string | null {
  const normalized = normalizeTeacherPunctuation(value);
  return TEACHER_NAME_RE.test(normalized) ? normalized : null;
}

export function parseLesson(rawText: string) {
  const parts = rawText
    .split(/\n|\s{3,}/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (!parts.length) return { subject: "Нету пары", teacher: "", room: "" };

  const subjectParts: string[] = [];
  const teachers: string[] = [];
  const rooms: string[] = [];
  let reachedTeacherOrRoom = false;

  // Запятая разделяет преподавателей, кабинеты и иногда предмет с
  // преподавателем. Разбираем каждую часть отдельно, чтобы корректно
  // обработать «каб 310, каб. 509» и «Предмет, Иванов И.И.».
  const addSegment = (segment: string) => {
    const value = cleanPart(segment);
    if (!value) return;

    if (isRoom(value)) {
      rooms.push(value);
      reachedTeacherOrRoom = true;
      return;
    }

    const teacher = normalizeTeacherName(value);
    if (teacher) {
      teachers.push(teacher);
      reachedTeacherOrRoom = true;
      return;
    }

    // Преподаватель может стоять в конце строки предмета без запятой.
    const normalized = normalizeTeacherPunctuation(value);
    const suffix = normalized.match(
      /^(.*\S)\s+([А-ЯЁ][а-яё]+(?:-[А-ЯЁ][а-яё]+)?\.?\s*[А-ЯЁ]\.\s*[А-ЯЁ]\.?)$/,
    );
    const suffixTeacher = suffix ? normalizeTeacherName(suffix[2]) : null;
    if (suffix && suffixTeacher) {
      if (!reachedTeacherOrRoom) subjectParts.push(suffix[1]);
      teachers.push(suffixTeacher);
      reachedTeacherOrRoom = true;
      return;
    }

    // Предмет может занимать несколько строк — всё до преподавателя
    // и кабинета считаем названием предмета.
    if (!reachedTeacherOrRoom) {
      subjectParts.push(value);
    }
  };

  for (const part of parts) {
    for (const segment of part.split(",")) {
      addSegment(segment);
    }
  }

  let subject = cleanPart(subjectParts.join(" "));
  if (!subject) subject = "Нету пары";
  if (/^классный час/i.test(subject)) subject = "Классный час";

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

  validateImportedLessons(dataForDataBase);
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

async function downloadScheduleFile(settingsOverride?: Settings): Promise<string> {
  const settings = settingsOverride ?? (await loadAppSettings());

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
  await FileSystem.deleteAsync(temporaryFileUri, { idempotent: true });

  try {
    const downloadResult = await FileSystem.downloadAsync(url, temporaryFileUri);
    if (downloadResult.status !== 200) {
      throw new Error(`Ошибка скачивания: статус ${downloadResult.status}`);
    }

    const fileContent = await FileSystem.readAsStringAsync(temporaryFileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const workbook = XLSX.read(fileContent, { type: "base64" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName || !workbook.Sheets[firstSheetName]) {
      throw new Error("Файл XLSX не содержит доступного листа расписания.");
    }

    // Старый кэш остаётся нетронутым до тех пор, пока новый файл не прошёл
    // проверку как XLSX-книга с доступным листом.
    await FileSystem.moveAsync({ from: temporaryFileUri, to: fileUri });
    cachedWorksheet = workbook.Sheets[firstSheetName];
    return fileUri;
  } finally {
    await FileSystem.deleteAsync(temporaryFileUri, { idempotent: true });
  }
}
