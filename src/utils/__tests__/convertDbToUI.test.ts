import {
  transformDbToUiSchedule,
  LESSON_TIMES,
  LESSON_TIME_SATURDAY,
} from "../convertDbToUI";
import { DataBaseScheduleItem } from "../../types/models";

const makeLesson = (
  overrides: Partial<DataBaseScheduleItem> = {},
): DataBaseScheduleItem => ({
  id: 1,
  subject: "Математика",
  teacher: "Иванов",
  room: "каб. 101",
  day_of_week: 1,
  lesson_number: 1,
  week_type: "upper",
  ...overrides,
});

describe("transformDbToUiSchedule", () => {
  it("пустой массив — пустой результат", () => {
    expect(transformDbToUiSchedule([])).toEqual([]);
  });

  it("группирует пары по дням недели", () => {
    const result = transformDbToUiSchedule([
      makeLesson({ id: 1, day_of_week: 1, lesson_number: 1 }),
      makeLesson({ id: 2, day_of_week: 1, lesson_number: 2 }),
      makeLesson({ id: 3, day_of_week: 2, lesson_number: 1 }),
    ]);

    expect(result).toHaveLength(2);
    expect(result[0].title).toBe("Понедельник");
    expect(result[0].data).toHaveLength(2);
    expect(result[1].title).toBe("Вторник");
    expect(result[1].data).toHaveLength(1);
  });

  it("сортирует дни по возрастанию номера", () => {
    const result = transformDbToUiSchedule([
      makeLesson({ id: 1, day_of_week: 5 }),
      makeLesson({ id: 2, day_of_week: 1 }),
      makeLesson({ id: 3, day_of_week: 3 }),
    ]);

    expect(result.map((d) => d.title)).toEqual([
      "Понедельник",
      "Среда",
      "Пятница",
    ]);
  });

  it("для субботы (day_of_week = 6) берёт субботние времена", () => {
    const result = transformDbToUiSchedule([
      makeLesson({ id: 1, day_of_week: 6, lesson_number: 2 }),
    ]);

    expect(result[0].title).toBe("Суббота");
    expect(result[0].data[0].time).toBe(LESSON_TIME_SATURDAY[2]);
  });

  it("для буднего дня берёт обычные времена", () => {
    const result = transformDbToUiSchedule([
      makeLesson({ id: 1, day_of_week: 3, lesson_number: 4 }),
    ]);

    expect(result[0].data[0].time).toBe(LESSON_TIMES[4]);
  });

  it("неизвестный день недели — «Неизвестный день»", () => {
    const result = transformDbToUiSchedule([
      makeLesson({ id: 1, day_of_week: 9 }),
    ]);

    expect(result[0].title).toBe("Неизвестный день");
  });

  it("null в teacher/room заменяется пустой строкой", () => {
    const result = transformDbToUiSchedule([
      makeLesson({ id: 1, teacher: null, room: null }),
    ]);

    expect(result[0].data[0].teacher).toBe("");
    expect(result[0].data[0].room).toBe("");
  });

  it("сохраняет id, предмет, преподавателя и кабинет", () => {
    const result = transformDbToUiSchedule([
      makeLesson({
        id: 42,
        subject: "Физика",
        teacher: "Петров",
        room: "каб. 202",
      }),
    ]);

    expect(result[0].data[0]).toMatchObject({
      id: 42,
      subject: "Физика",
      teacher: "Петров",
      room: "каб. 202",
    });
  });
});
