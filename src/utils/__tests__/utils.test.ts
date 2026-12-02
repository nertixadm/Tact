import {
  getTypeWeek,
  getDayNumber,
  isCurrentSchedule,
  getScheduleProgress,
  getScheduleState,
  isGoogleSheetsUrl,
  extractGoogleSheetsInfo,
  errorMessage,
} from "../utils";

describe("getTypeWeek", () => {
  it("дата якоря 05.01.2026 — верхняя неделя", () => {
    expect(getTypeWeek(new Date(2026, 0, 5))).toBe("upper");
  });

  it("+7 дней от якоря — нижняя неделя", () => {
    expect(getTypeWeek(new Date(2026, 0, 12))).toBe("lower");
  });

  it("+14 дней от якоря — снова верхняя неделя", () => {
    expect(getTypeWeek(new Date(2026, 0, 19))).toBe("upper");
  });

  // Known behavior: для дат ДО якоря weeksPassed уходит в минус,
  // -1 % 2 !== 0, поэтому неделя считается нижней
  it("known behavior: дата до якоря (меньше недели) — нижняя неделя", () => {
    expect(getTypeWeek(new Date(2026, 0, 1))).toBe("lower");
  });

  it("принимает строковую дату", () => {
    expect(getTypeWeek("2026-01-05")).toBe("upper");
  });
});

describe("getDayNumber", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("воскресенье — 7", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 4, 12, 0, 0)); // воскресенье
    expect(getDayNumber()).toBe(7);
  });

  it("понедельник — 1", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 5, 12, 0, 0)); // понедельник
    expect(getDayNumber()).toBe(1);
  });

  it("суббота — 6", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 10, 12, 0, 0)); // суббота
    expect(getDayNumber()).toBe(6);
  });
});

describe("isCurrentSchedule", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  const setTime = (hours: number, minutes: number) => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 5, hours, minutes, 0));
  };

  it("до начала пары — false", () => {
    setTime(8, 0);
    expect(isCurrentSchedule("08:45 - 09:30 | 09:35 - 10:20")).toBe(false);
  });

  it("внутри пары (первая половина) — true", () => {
    setTime(9, 0);
    expect(isCurrentSchedule("08:45 - 09:30 | 09:35 - 10:20")).toBe(true);
  });

  it("внутри пары (вторая половина после «|») — true", () => {
    setTime(10, 0);
    expect(isCurrentSchedule("08:45 - 09:30 | 09:35 - 10:20")).toBe(true);
  });

  it("во время перерыва между частями пары — false", () => {
    setTime(9, 32);
    expect(isCurrentSchedule("08:45 - 09:30 | 09:35 - 10:20")).toBe(false);
  });

  it("после конца пары — false", () => {
    setTime(10, 30);
    expect(isCurrentSchedule("08:45 - 09:30 | 09:35 - 10:20")).toBe(false);
  });

  it("ровно в момент окончания — false (конец не включительно)", () => {
    setTime(10, 20);
    expect(isCurrentSchedule("08:45 - 09:30 | 09:35 - 10:20")).toBe(false);
  });

  it("пустая строка — false", () => {
    setTime(9, 0);
    expect(isCurrentSchedule("")).toBe(false);
  });

  it("строка без диапазона — false", () => {
    setTime(9, 0);
    expect(isCurrentSchedule("08:45")).toBe(false);
  });
});

describe("getScheduleProgress", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  const setTime = (hours: number, minutes: number) => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 5, hours, minutes, 0));
  };

  it("до начала пары — 0", () => {
    setTime(8, 0);
    expect(getScheduleProgress("08:45 - 10:20")).toBe(0);
  });

  it("после конца пары — 100", () => {
    setTime(11, 0);
    expect(getScheduleProgress("08:45 - 10:20")).toBe(100);
  });

  it("середина пары — около 50%", () => {
    // 08:45 - 10:20 = 95 минут; середина — 09:32-09:33
    setTime(9, 33);
    expect(getScheduleProgress("08:45 - 10:20")).toBe(51);
  });

  it("строка с «|» — прогресс считает только учебные минуты", () => {
    // 08:45 - 10:20 содержит 90 учебных минут; 09:00 → 15 минут ≈ 17%
    setTime(9, 0);
    expect(getScheduleProgress("08:45 - 09:30 | 09:35 - 10:20")).toBe(17);
  });

  it("во время перерыва не добавляет в прогресс минуты перерыва", () => {
    setTime(9, 32);
    expect(getScheduleProgress("08:45 - 09:30 | 09:35 - 10:20")).toBe(50);
  });

  it("пустая строка — 0", () => {
    setTime(9, 0);
    expect(getScheduleProgress("")).toBe(0);
  });
});

describe("getScheduleState", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  const setTime = (hours: number, minutes: number) => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 0, 5, hours, minutes, 0));
  };

  it("будущая пара имеет состояние future", () => {
    setTime(8, 0);
    expect(getScheduleState("08:45 - 10:20")).toBe("future");
  });

  it("идущая пара имеет состояние current", () => {
    setTime(9, 0);
    expect(getScheduleState("08:45 - 10:20")).toBe("current");
  });

  it("завершённая пара имеет состояние past", () => {
    setTime(11, 0);
    expect(getScheduleState("08:45 - 10:20")).toBe("past");
  });

  it("перерыв между частями не считается текущей парой", () => {
    setTime(9, 32);
    expect(getScheduleState("08:45 - 09:30 | 09:35 - 10:20")).toBe("future");
  });

  it("пара на прошедшем дне имеет состояние past независимо от времени", () => {
    setTime(8, 0);
    expect(getScheduleState("08:45 - 10:20", new Date(2026, 0, 4))).toBe("past");
  });

  it("пара на будущем дне имеет состояние future независимо от времени", () => {
    setTime(11, 0);
    expect(getScheduleState("08:45 - 10:20", new Date(2026, 0, 6))).toBe("future");
  });
});

describe("isGoogleSheetsUrl", () => {
  it("валидная ссылка на Google-таблицу — true", () => {
    expect(
      isGoogleSheetsUrl(
        "https://docs.google.com/spreadsheets/d/1DNpecZRiMB9TVFui9OR2q9fvpwARaESA/edit?gid=123",
      ),
    ).toBe(true);
  });

  it("http (без s) тоже допустим", () => {
    expect(
      isGoogleSheetsUrl("http://docs.google.com/spreadsheets/d/abc/edit"),
    ).toBe(true);
  });

  it("чужой домен — false", () => {
    expect(isGoogleSheetsUrl("https://evil.com/d/abc")).toBe(false);
  });

  it("случайный URL — false", () => {
    expect(isGoogleSheetsUrl("https://example.com/table")).toBe(false);
  });

  it("пустая строка — false", () => {
    expect(isGoogleSheetsUrl("")).toBe(false);
  });
});

describe("extractGoogleSheetsInfo", () => {
  it("извлекает id и gid из полной ссылки (хвост после # отсекается)", () => {
    const { id, gid } = extractGoogleSheetsInfo(
      "https://docs.google.com/spreadsheets/d/1DNpecZRiMB9TVFui9OR2q9fvpwARaESA/edit?gid=1239985568#gid=1239985568",
    );
    expect(id).toBe("1DNpecZRiMB9TVFui9OR2q9fvpwARaESA");
    expect(gid).toBe("1239985568");
  });

  it("gid в хэше (#gid=...) тоже извлекается", () => {
    const { gid } = extractGoogleSheetsInfo(
      "https://docs.google.com/spreadsheets/d/abc/edit#gid=777",
    );
    expect(gid).toBe("777");
  });

  it("без gid возвращает null", () => {
    const { id, gid } = extractGoogleSheetsInfo(
      "https://docs.google.com/spreadsheets/d/abc/edit",
    );
    expect(id).toBe("abc");
    expect(gid).toBeNull();
  });

  // Known behavior: id извлекается даже из не-Google ссылки,
  // проверка домена — задача isGoogleSheetsUrl
  it("known behavior: id извлекается из чужого домена", () => {
    const { id } = extractGoogleSheetsInfo("https://evil.com/d/abc");
    expect(id).toBe("abc");
  });

  it("строка без /d/ — id равен null", () => {
    const { id } = extractGoogleSheetsInfo("https://docs.google.com/");
    expect(id).toBeNull();
  });
});

describe("errorMessage", () => {
  it("из Error берёт message", () => {
    expect(errorMessage(new Error("что-то сломалось"))).toBe(
      "что-то сломалось",
    );
  });

  it("строка возвращается как есть", () => {
    expect(errorMessage("просто строка")).toBe("просто строка");
  });

  it("Error без message — «Неизвестная ошибка»", () => {
    expect(errorMessage(new Error())).toBe("Неизвестная ошибка");
  });

  it("не-Error и не-строка — «Неизвестная ошибка»", () => {
    expect(errorMessage(42)).toBe("Неизвестная ошибка");
    expect(errorMessage(null)).toBe("Неизвестная ошибка");
    expect(errorMessage(undefined)).toBe("Неизвестная ошибка");
  });
});
