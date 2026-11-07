import AsyncStorage from "@react-native-async-storage/async-storage";
import { Settings } from "../types/models";

export const DEFAULT_TABLE_URL =
  "https://docs.google.com/spreadsheets/d/1aUdgTonuua6JZHEFojLeo_jtSd1AO-1K/edit?gid=1197657310#gid=1197657310";

const KEYS = {
  GROUP: "user_group",
  LAST_UPDATE: "table_last_update",
  URL: "url",
};

export const saveAppSettings = async (
  group: string,
  date: Date | string,
  url: string,
): Promise<void> => {
  await AsyncStorage.multiSet([
    [KEYS.GROUP, group],
    [KEYS.LAST_UPDATE, date.toString()],
    [KEYS.URL, url],
  ]);
};

export const loadAppSettings = async (): Promise<Settings> => {
  try {
    const entries = await AsyncStorage.multiGet([
      KEYS.GROUP,
      KEYS.LAST_UPDATE,
      KEYS.URL,
    ]);
    const stored = new Map(entries);

    return {
      group: stored.get(KEYS.GROUP) || "",
      lastUpdate: stored.get(KEYS.LAST_UPDATE) || null,
      url: stored.get(KEYS.URL) || DEFAULT_TABLE_URL,
    };
  } catch (error) {
    console.error("Не удалось прочитать настройки:", error);
    return {
      group: "",
      lastUpdate: null,
      url: DEFAULT_TABLE_URL,
    };
  }
};
