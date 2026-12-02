import { WeekType } from "../types/models";

export const errorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return "Неизвестная ошибка";
};

export const getDayNumber = ( ) => {
  const date = new Date();
  const day = date.getDay();
  
  return day === 0 ? 7 : day;
};

export const getTypeWeek = (dateInput?: string | Date): WeekType => {
    const targetDate = dateInput ? new Date(dateInput) : new Date();

    const anchorDate = new Date(2026, 0, 5, 0, 0, 0);

    const targetZeroTime = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());

    const msInDay = 24 * 60 * 60 * 1000;
    const daysPassed = Math.floor((targetZeroTime.getTime() - anchorDate.getTime()) / msInDay);

    const weeksPassed = Math.floor(daysPassed / 7);
    return (weeksPassed % 2 === 0) ? 'upper' : 'lower';
};


export const getTypeWeekText = (type : string) : string => {
    return type === "upper" ? "Верхняя неделя" : "Нижняя неделя";
}

interface TimeSegment {
    start: number;
    end: number;
}

export type ScheduleState = "past" | "current" | "future";

const timeToMinutes = (t: string): number | null => {
    const match = t.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return null;

    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours > 23 || minutes > 59) return null;
    return hours * 60 + minutes;
};

const parseTimeSegments = (raw: string): TimeSegment[] => {
    return raw
        .split("|")
        .map((part) => part.trim().match(/^(\S+)\s*-\s*(\S+)$/))
        .map((match) => {
            if (!match) return null;
            const start = timeToMinutes(match[1]);
            const end = timeToMinutes(match[2]);
            if (start === null || end === null || end <= start) return null;
            return { start, end };
        })
        .filter((segment): segment is TimeSegment => segment !== null);
};

export const isCurrentSchedule = (time: string): boolean => {
    if (!time) return false;
    const segments = parseTimeSegments(time);
    if (segments.length === 0) return false;

    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    return segments.some(({ start, end }) => nowMinutes >= start && nowMinutes < end);
};

export const getScheduleState = (time: string, scheduleDate: Date = new Date()): ScheduleState => {
    const segments = parseTimeSegments(time);
    if (segments.length === 0) return "future";

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetDate = new Date(
        scheduleDate.getFullYear(),
        scheduleDate.getMonth(),
        scheduleDate.getDate(),
    );

    if (targetDate < today) return "past";
    if (targetDate > today) return "future";

    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    if (segments.some(({ start, end }) => nowMinutes >= start && nowMinutes < end)) {
        return "current";
    }

    if (nowMinutes >= segments[segments.length - 1].end) {
        return "past";
    }

    return "future";
};


export const getScheduleProgress = (raw: string): number => {
    if (!raw) return 0;
    const segments = parseTimeSegments(raw);
    if (segments.length === 0) return 0;

    const now = new Date();
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    const totalDuration = segments.reduce(
        (total, segment) => total + segment.end - segment.start,
        0,
    );
    const elapsed = segments.reduce((total, segment) => {
        if (currentMinutes <= segment.start) return total;
        return total + Math.min(currentMinutes, segment.end) - segment.start;
    }, 0);

    return Math.round((elapsed / totalDuration) * 100);
};


export function isGoogleSheetsUrl(url: string): boolean {
  return /^https?:\/\/docs\.google\.com\/spreadsheets\/d\/[^/?#]+\/?/i.test(url);
}

export function extractGoogleSheetsInfo(url: string): { id: string | null; gid: string | null } {
  const idMatch = url.match(/\/d\/([^/?#]+)/);
  const id = idMatch ? idMatch[1] : null;

  const gidMatch = url.match(/[?#&]gid=([^&#]+)/);
  const gid = gidMatch ? gidMatch[1] : null;

  return { id, gid };
}

export function getDownloadUrl(
  spreadsheetId: string,
  sheetId: string | null = null,
  format: string = 'xlsx'
): string {
  let url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=${format}`;
  if (sheetId) {
    url += `&gid=${sheetId}`;
  }
  return url;
}
