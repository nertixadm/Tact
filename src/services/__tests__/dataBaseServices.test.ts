import { DataBaseService } from "../dataBaseServices";
import { DataBaseScheduleItem } from "../../types/models";

// Мок expo-sqlite: база подменяется объектом с jest-функциями
jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(),
}));

import * as SQLLite from "expo-sqlite";

const openDatabaseAsync = SQLLite.openDatabaseAsync as jest.Mock;

type MockDb = {
  execAsync: jest.Mock;
  getAllAsync: jest.Mock;
  runAsync: jest.Mock;
  withTransactionAsync: jest.Mock;
};

const makeMockDb = (): MockDb => {
  const db: MockDb = {
    execAsync: jest.fn().mockResolvedValue(undefined),
    getAllAsync: jest.fn().mockResolvedValue([]),
    runAsync: jest.fn().mockResolvedValue(undefined),
    // Транзакция просто выполняет переданный колбэк
    withTransactionAsync: jest
      .fn()
      .mockImplementation((fn: () => Promise<void>) => fn()),
  };
  return db;
};

const makeLesson = (): Omit<DataBaseScheduleItem, "id"> => ({
  subject: "Математика",
  teacher: "Иванов",
  room: "каб. 101",
  day_of_week: 1,
  lesson_number: 1,
  week_type: "upper",
});

describe("DataBaseService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("replaceLessons с пустым массивом бросает ошибку по-русски", async () => {
    const service = new DataBaseService();
    await expect(service.replaceLessons([])).rejects.toThrow(
      "Расписание получилось пустым",
    );
    // До базы дело не доходит
    expect(openDatabaseAsync).not.toHaveBeenCalled();
  });

  it("replaceLessons с не-массивом бросает ошибку", async () => {
    const service = new DataBaseService();
    await expect(
      service.replaceLessons(null as unknown as []),
    ).rejects.toThrow("Расписание получилось пустым");
  });

  it("успешный replaceLessons очищает таблицу и вставляет записи", async () => {
    const db = makeMockDb();
    openDatabaseAsync.mockResolvedValue(db);

    const service = new DataBaseService();
    await service.replaceLessons([makeLesson(), makeLesson()]);

    expect(db.withTransactionAsync).toHaveBeenCalledTimes(1);
    expect(db.execAsync).toHaveBeenCalledWith("DELETE FROM lessons;");
    expect(db.runAsync).toHaveBeenCalledTimes(2);
  });

  // Регрессия: падение одной операции не должно убивать очередь —
  // следующая операция обязана выполниться
  it("очередь живёт после падающей операции: вторая выполняется", async () => {
    const db = makeMockDb();
    // Первая транзакция падает, вторая — работает
    db.withTransactionAsync
      .mockRejectedValueOnce(new Error("диск переполнен"))
      .mockImplementation((fn: () => Promise<void>) => fn());

    openDatabaseAsync.mockResolvedValue(db);

    const service = new DataBaseService();

    await expect(service.replaceLessons([makeLesson()])).rejects.toThrow(
      "диск переполнен",
    );

    // Вторая операция выполняется, несмотря на падение первой
    await expect(
      service.replaceLessons([makeLesson()]),
    ).resolves.toBeUndefined();

    expect(db.withTransactionAsync).toHaveBeenCalledTimes(2);
  });

  it("ошибка первой операции пробрасывается вызывающему", async () => {
    const db = makeMockDb();
    db.withTransactionAsync.mockRejectedValue(new Error("беда"));
    openDatabaseAsync.mockResolvedValue(db);

    const service = new DataBaseService();
    await expect(service.replaceLessons([makeLesson()])).rejects.toThrow(
      "беда",
    );
  });

  it("getLessons мапит день «8» (завтра-воскресенье) на «1»", async () => {
    const db = makeMockDb();
    openDatabaseAsync.mockResolvedValue(db);

    const service = new DataBaseService();
    await service.getLessons("8", "upper");

    expect(db.getAllAsync).toHaveBeenCalledWith(expect.any(String), [
      "1",
      "upper",
    ]);
  });

  it("getLessons передаёт день и тип недели в запрос", async () => {
    const db = makeMockDb();
    openDatabaseAsync.mockResolvedValue(db);

    const service = new DataBaseService();
    await service.getLessons("3", "lower");

    expect(db.getAllAsync).toHaveBeenCalledWith(expect.any(String), [
      "3",
      "lower",
    ]);
  });
});
