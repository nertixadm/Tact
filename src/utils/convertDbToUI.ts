import { DataBaseScheduleItem, ScheduleListProps, ScheduleItem } from "../types/models"

export const LESSON_TIMES: Record<number, string> = {
    1: "08:45 - 09:30 | 09:35 - 10:20",
    2: "10:30 - 11:15 | 11:35 - 12:20",
    3: "13:00 - 13:45 | 13:50 - 14:35",
    4: "14:45 - 15:30 | 15:35 - 16:20",
    5: "16:30 - 17:15 | 17:20 - 18:05",
};

// Четверг: после третьей пары — кураторский час, затем четвёртая пара.
// Пятая пара в четверг не показывается: 5-й слот таблицы — это 4-я пара.
export const LESSON_TIMES_THURSDAY: Record<number, string> = {
    1: "08:45 - 09:30 | 09:35 - 10:20",
    2: "10:30 - 11:15 | 11:35 - 12:20",
    3: "13:00 - 13:45 | 13:50 - 14:35",
    4: "14:35 - 15:30",
    5: "15:35 - 17:15",
};

export const LESSON_TIME_SATURDAY : Record<number, string> = {
    1 : "09:00 - 09:45 | 09:50 - 10:35",
    2 : "10:45 - 11:30 | 11:35 - 12:20",
    3 : "12:30 - 13:15 | 13:20 - 14:05"
}

export const DAYS_NAMES: Record<number, string> = {
    1: 'Понедельник',
    2: 'Вторник',
    3: 'Среда',
    4: 'Четверг',
    5: 'Пятница',
    6: 'Суббота',
};

export const CURATOR_HOUR_SUBJECT = "Кураторский час";

// Пустые ячейки таблицы превращаются в «Нету пары» — такие записи
// не должны попадать в интерфейс.
export function isRealLesson(subject: string | null | undefined): boolean {
    const value = (subject ?? "").trim();
    if (!value) return false;
    const lower = value.toLowerCase();
    return lower !== "нету пары" && lower !== "нет пары";
}

function getLessonTime(day: number, lessonNumber: number): string {
    if (day === 6) return LESSON_TIME_SATURDAY[lessonNumber] ?? "";
    if (day === 4) return LESSON_TIMES_THURSDAY[lessonNumber] ?? "";
    return LESSON_TIMES[lessonNumber] ?? "";
}

export function transformDbToUiSchedule(dbLessons: DataBaseScheduleItem[]): ScheduleListProps[] {
    const byDay = new Map<number, DataBaseScheduleItem[]>();

    for (const lesson of dbLessons) {
        if (!isRealLesson(lesson.subject)) continue;
        if (lesson.lesson_number < 1 || lesson.lesson_number > 5) continue;

        const dayLessons = byDay.get(lesson.day_of_week) ?? [];
        dayLessons.push(lesson);
        byDay.set(lesson.day_of_week, dayLessons);
    }

    // В четверг 4-й слот всегда кураторский час. Содержимое 5-го слота
    // таблицы — это четвёртая пара, поэтому оно выводится по новому времени.
    const thursday = byDay.get(4);
    if (thursday && thursday.length > 0) {
        const withoutCuratorSlot = thursday.filter(
            (lesson) => lesson.lesson_number !== 4,
        );
        withoutCuratorSlot.push({
            id: -404,
            subject: CURATOR_HOUR_SUBJECT,
            teacher: "",
            room: "",
            day_of_week: 4,
            lesson_number: 4,
            week_type: "both",
        });
        byDay.set(4, withoutCuratorSlot);
    }

    return [...byDay.entries()]
        .sort(([dayA], [dayB]) => dayA - dayB)
        .map(([day, lessons]) => {
            const data: ScheduleItem[] = lessons
                .sort((a, b) => a.lesson_number - b.lesson_number)
                .map((lesson) => ({
                    id: lesson.id,
                    subject: lesson.subject,
                    teacher: lesson.teacher ? lesson.teacher : "",
                    room: lesson.room ? lesson.room : "",
                    time: getLessonTime(day, lesson.lesson_number),
                }));

            return {
                title: DAYS_NAMES[day] || "Неизвестный день",
                data,
            };
        });
}
