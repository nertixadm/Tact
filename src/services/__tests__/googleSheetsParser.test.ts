import { parseLesson } from "../googleSheetsParser";

// Модули окружения парсера мокаем: parseLesson — чистая функция,
// но сам модуль тянет expo-file-system, expo-sqlite и AsyncStorage
jest.mock("expo-file-system/legacy", () => ({
  cacheDirectory: "file:///cache/",
  EncodingType: { Base64: "base64" },
  getInfoAsync: jest.fn(),
  readAsStringAsync: jest.fn(),
  downloadAsync: jest.fn(),
}));

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(),
}));

jest.mock("@react-native-async-storage/async-storage", () => ({
  multiGet: jest.fn(),
  multiSet: jest.fn(),
}));

describe("parseLesson", () => {
  it("предмет + преподаватель + кабинет через переводы строк", () => {
    const result = parseLesson("Математика\nИванов И.И.\nкаб. 101");
    expect(result).toEqual({
      subject: "Математика",
      teacher: "Иванов И.И.",
      room: "каб. 101",
    });
  });

  it("разделитель — 3 и более пробелов", () => {
    const result = parseLesson("Физика   Петров П.П.   каб. 202");
    expect(result).toEqual({
      subject: "Физика",
      teacher: "Петров П.П.",
      room: "каб. 202",
    });
  });

  it("пустая строка — «Нету пары»", () => {
    expect(parseLesson("")).toEqual({
      subject: "Нету пары",
      teacher: "",
      room: "",
    });
  });

  it("строка из пробелов — «Нету пары»", () => {
    expect(parseLesson("   \n   ")).toEqual({
      subject: "Нету пары",
      teacher: "",
      room: "",
    });
  });

  it("«спортзал» распознаётся как кабинет", () => {
    const result = parseLesson("Физкультура\nСидоров А.А.\nспортзал");
    expect(result.room).toBe("спортзал");
    expect(result.teacher).toBe("Сидоров А.А.");
  });

  it("«актовый зал» распознаётся как кабинет (по «актов» и «зал»)", () => {
    const result = parseLesson("Мероприятие\nактовый зал");
    expect(result.room).toBe("актовый зал");
    expect(result.teacher).toBe("");
  });

  it("числовой кабинет распознаётся по цифрам", () => {
    const result = parseLesson("Химия\nКузнецова В.В.\n315");
    expect(result.room).toBe("315");
  });

  it("несколько преподавателей объединяются через запятую", () => {
    const result = parseLesson(
      "Иностранный язык\nИванова А.А.\nПетрова Б.Б.\nкаб. 404",
    );
    expect(result.teacher).toBe("Иванова А.А., Петрова Б.Б.");
    expect(result.room).toBe("каб. 404");
  });

  it("только предмет — преподаватель и кабинет пустые", () => {
    const result = parseLesson("Классный час");
    expect(result).toEqual({
      subject: "Классный час",
      teacher: "",
      room: "",
    });
  });
});
