import {
  saveAppSettings,
  loadAppSettings,
  DEFAULT_TABLE_URL,
} from "../settingsManager";

// In-memory мок AsyncStorage
jest.mock("@react-native-async-storage/async-storage", () => {
  let store: Record<string, string> = {};
  return {
    __resetStore: () => {
      store = {};
    },
    multiSet: jest.fn(async (pairs: [string, string][]) => {
      for (const [key, value] of pairs) {
        store[key] = value;
      }
    }),
    multiGet: jest.fn(async (keys: string[]) => {
      return keys.map(
        (key) => [key, store[key] ?? null] as [string, string | null],
      );
    }),
  };
});

import AsyncStorage from "@react-native-async-storage/async-storage";

const resetStore = (AsyncStorage as unknown as { __resetStore: () => void })
  .__resetStore;

describe("settingsManager", () => {
  beforeEach(() => {
    resetStore();
    jest.clearAllMocks();
  });

  it("без сохранённого URL возвращает DEFAULT_TABLE_URL", async () => {
    const settings = await loadAppSettings();
    expect(settings.url).toBe(DEFAULT_TABLE_URL);
    expect(settings.group).toBe("");
    expect(settings.lastUpdate).toBeNull();
  });

  it("DEFAULT_TABLE_URL — валидная ссылка на Google-таблицу", () => {
    expect(DEFAULT_TABLE_URL).toMatch(
      /^https:\/\/docs\.google\.com\/spreadsheets\/d\//,
    );
  });

  it("круговой save/load: сохранённые значения читаются обратно", async () => {
    await saveAppSettings("ИС-21", "2026-01-05T10:00:00", "https://docs.google.com/spreadsheets/d/abc/edit");

    const settings = await loadAppSettings();
    expect(settings.group).toBe("ИС-21");
    expect(settings.lastUpdate).toBe("2026-01-05T10:00:00");
    expect(settings.url).toBe(
      "https://docs.google.com/spreadsheets/d/abc/edit",
    );
  });

  it("save принимает Date и превращает её в строку", async () => {
    const date = new Date(2026, 0, 5, 12, 0, 0);
    await saveAppSettings("ИС-21", date, "https://example.com");

    const settings = await loadAppSettings();
    expect(settings.lastUpdate).toBe(date.toString());
  });

  it("при ошибке чтения возвращает настройки по умолчанию", async () => {
    (AsyncStorage.multiGet as jest.Mock).mockRejectedValueOnce(
      new Error("хранилище недоступно"),
    );

    const settings = await loadAppSettings();
    expect(settings.url).toBe(DEFAULT_TABLE_URL);
    expect(settings.group).toBe("");
    expect(settings.lastUpdate).toBeNull();
  });
});
