import { create } from "zustand";
import { getTypeWeek } from "../utils/utils";
import { transformDbToUiSchedule } from "../utils/convertDbToUI";
import { ScheduleListProps, WeekType } from "../types/models";
import { DataBaseService } from "./dataBaseServices";
import { loadAppSettings } from "../utils/settingsManager";

interface ScheduleState {
  isShowLoadingPage: boolean;
  setIsShowLoadingPage: (newState: boolean) => Promise<void>;

  isFirstStart: boolean | null;
  checkFirstStart: () => Promise<void>;

  dateLast: string | null;

  typeWeek: WeekType;
  isChangedTypeWeek: boolean;
  setTypeWeek: (newCase: "current" | "lower" | "upper") => void;
  refreshWeekTypes: () => void;

  scheduleWeekly: ScheduleListProps[];
  scheduleByWeek: Record<WeekType, ScheduleListProps[]>;

  isLoading: boolean;
  isLoaded: boolean;

  db: null | DataBaseService;
  setDbInstance: (dbInstance: DataBaseService) => void;

  fetchSchedules: () => Promise<void>;
  fetchSchedulesForWeek: (weekType: WeekType) => Promise<void>;
}

export const useAppStore = create<ScheduleState>((set, get) => {
  return {
    isShowLoadingPage: false,
    setIsShowLoadingPage: async (newState: boolean) =>
      set({ isShowLoadingPage: newState }),

    isFirstStart: null,
    checkFirstStart: async () => {
      const settings = await loadAppSettings();
      if (settings.group && settings.lastUpdate) set({ isFirstStart: false });
      else set({ isFirstStart: true });
    },

    dateLast: null,

    typeWeek: getTypeWeek(),
    isChangedTypeWeek: false,

    setTypeWeek: (newCase: "current" | "lower" | "upper") => {
      if (newCase === "current") {
        set({
          isChangedTypeWeek: false,
          typeWeek: getTypeWeek(),
        });
      } else {
        set({
          isChangedTypeWeek: true,
          typeWeek: newCase,
        });
      }
    },

    refreshWeekTypes: () => {
      if (get().isChangedTypeWeek) return;
      set({ typeWeek: getTypeWeek() });
    },

    scheduleWeekly: [],
    scheduleByWeek: {
      upper: [],
      lower: [],
    },
    isLoading: false,
    isLoaded: false,

    db: null,
    setDbInstance: (dbInstance: DataBaseService) => {
      if (get().db == null) set({ db: dbInstance });
    },

    fetchSchedules: async () => {
      try {
        const db = get().db;
        if (!db) return;

        if (get().isLoading) return;

        const todayStr = new Date().toDateString();

        if (get().dateLast !== todayStr) {
          get().refreshWeekTypes();
        }

        set({
          isLoading: true,
          dateLast: todayStr,
        });

        const weekType = get().typeWeek;
        const dataWeekly = await db.getLessonsWeek(weekType);
        const schedulesWeekly = transformDbToUiSchedule(dataWeekly);
        set((state) => ({
          scheduleWeekly: schedulesWeekly,
          scheduleByWeek: {
            ...state.scheduleByWeek,
            [weekType]: schedulesWeekly,
          },
          isLoaded: true,
        }));
      } catch (error) {
        console.error("Ошибка загрузки расписания:", error);
      } finally {
        set({ isLoading: false });
      }
    },

    fetchSchedulesForWeek: async (weekType: WeekType) => {
      const db = get().db;
      if (!db) return;

      const dataWeekly = await db.getLessonsWeek(weekType);
      const schedulesWeekly = transformDbToUiSchedule(dataWeekly);
      set((state) => ({
        scheduleByWeek: {
          ...state.scheduleByWeek,
          [weekType]: schedulesWeekly,
        },
      }));
    },
  };
});
