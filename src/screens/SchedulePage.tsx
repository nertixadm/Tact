import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  PanResponder,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import ScreenWrapper from "../components/ScreenWrapper";
import { ScheduleList } from "../components/ScheduleList";
import { COLORS } from "../style/style";
import { useAppStore } from "../services/appStore";
import { loadAppSettings } from "../utils/settingsManager";
import { DAYS_NAMES } from "../utils/convertDbToUI";
import { getTypeWeek, getTypeWeekText, errorMessage } from "../utils/utils";
import { updateSchedulesDatabase } from "../services/googleSheetsParser";

const WEEK_DAYS = [
  { day: 1, short: "ПН" },
  { day: 2, short: "ВТ" },
  { day: 3, short: "СР" },
  { day: 4, short: "ЧТ" },
  { day: 5, short: "ПТ" },
  { day: 6, short: "СБ" },
];

const MONTHS = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const MAX_DAY_OFFSET = 8;

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function getVisibleDate(dayOffset: number): Date {
  const date = startOfToday();
  date.setDate(date.getDate() + dayOffset);

  // Воскресенье не является доступным днём расписания — перескакиваем
  // на ближайший будний день в направлении навигации.
  if (date.getDay() === 0) {
    date.setDate(date.getDate() + (dayOffset < 0 ? -1 : 1));
  }

  return date;
}

export default function SchedulePage() {
  const navigation = useNavigation<any>();
  const typeWeek = useAppStore((state) => state.typeWeek);
  const isChangedTypeWeek = useAppStore((state) => state.isChangedTypeWeek);
  const scheduleByWeek = useAppStore((state) => state.scheduleByWeek);
  const fetchSchedules = useAppStore((state) => state.fetchSchedules);
  const fetchSchedulesForWeek = useAppStore((state) => state.fetchSchedulesForWeek);
  const dateLast = useAppStore((state) => state.dateLast);

  const [dayOffset, setDayOffset] = useState(0);
  const [group, setGroup] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [timeTick, setTimeTick] = useState(() => Date.now());

  const moveDay = useCallback((direction: -1 | 1) => {
    setDayOffset((value) => {
      const next = Math.max(
        -MAX_DAY_OFFSET,
        Math.min(MAX_DAY_OFFSET, value + direction),
      );
      return next;
    });
  }, []);

  const dayPanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > Math.abs(gesture.dy) && Math.abs(gesture.dx) > 8,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx > 40) moveDay(-1);
          if (gesture.dx < -40) moveDay(1);
        },
      }),
    [moveDay],
  );

  useEffect(() => {
    const timer = setInterval(() => setTimeTick(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        try {
          await fetchSchedules();
          await fetchSchedulesForWeek(typeWeek === "upper" ? "lower" : "upper");
        } catch (error) {
          console.error("Ошибка загрузки второй недели:", error);
        }
      })();
      loadAppSettings()
        .then((settings) => setGroup(settings.group))
        .catch(() => setGroup(""));
    }, [fetchSchedules, fetchSchedulesForWeek, typeWeek]),
  );

  const selectedDate = useMemo(() => {
    return getVisibleDate(dayOffset);
  }, [dateLast, dayOffset, timeTick]);

  const selectedDay = selectedDate.getDay();
  const weekMonday = useMemo(() => {
    const monday = new Date(selectedDate);
    monday.setDate(selectedDate.getDate() - selectedDay + 1);
    return monday;
  }, [selectedDate, selectedDay]);
  const selectedWeekType = isChangedTypeWeek
    ? typeWeek
    : getTypeWeek(selectedDate);
  const scheduleWeekly = scheduleByWeek[selectedWeekType] ?? [];

  const lessons = useMemo(() => {
    if (selectedDay === 0) return [];
    const section = scheduleWeekly.find(
      (item) => item.title === DAYS_NAMES[selectedDay],
    );
    return section?.data ?? [];
  }, [scheduleWeekly, selectedDay]);

  const selectDate = useCallback((date: Date) => {
    const today = startOfToday();
    const millisecondsInDay = 24 * 60 * 60 * 1000;
    const offset = Math.round(
      (date.getTime() - today.getTime()) / millisecondsInDay,
    );
    setDayOffset(Math.max(-MAX_DAY_OFFSET, Math.min(MAX_DAY_OFFSET, offset)));
  }, []);

  const handleRefresh = async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    try {
      await updateSchedulesDatabase();
      await fetchSchedules();
      await fetchSchedulesForWeek(typeWeek === "upper" ? "lower" : "upper");
    } catch (error) {
      Alert.alert("Не удалось обновить расписание", errorMessage(error));
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <ScreenWrapper>
      <View style={styles.titleRow}>
        <Text style={styles.title}>Расписание</Text>
        <TouchableOpacity
          onPress={handleRefresh}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Обновить расписание"
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color={COLORS.accent} />
          ) : (
            <Ionicons name="refresh" size={22} color={COLORS.text_muted} />
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.weekCard}>
        <View style={styles.weekCardTop}>
          <TouchableOpacity
            onPress={() => navigation.navigate("SelectTypeWeek")}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.weekType}>{getTypeWeekText(selectedWeekType)}</Text>
          </TouchableOpacity>
          {group ? (
            <View style={styles.groupChip}>
              <Text style={styles.groupChipText}>{group}</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.month}>{MONTHS[selectedDate.getMonth()]}</Text>

        <View style={styles.dayNavigation} {...dayPanResponder.panHandlers}>
          <TouchableOpacity
            style={styles.dayArrow}
            onPress={() => moveDay(-1)}
            disabled={dayOffset <= -MAX_DAY_OFFSET}
            accessibilityRole="button"
            accessibilityLabel="Предыдущий день"
          >
            <Ionicons
              name="chevron-back"
              size={22}
              color={dayOffset <= -MAX_DAY_OFFSET ? COLORS.text_muted : COLORS.text_primary}
            />
          </TouchableOpacity>

          <View style={styles.daysRow}>
            {WEEK_DAYS.map(({ day, short }) => {
              const date = new Date(weekMonday);
              date.setDate(weekMonday.getDate() + day - 1);
              const isSelected = selectedDay === day;

              return (
                <TouchableOpacity
                  key={day}
                  style={[styles.dayChip, isSelected && styles.dayChipActive]}
                  onPress={() => selectDate(date)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`${short} ${date.getDate()}`}
                >
                  <Text style={[styles.dayName, isSelected && styles.dayTextActive]}>
                    {short}
                  </Text>
                  <Text style={[styles.dayNumber, isSelected && styles.dayTextActive]}>
                    {date.getDate()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={styles.dayArrow}
            onPress={() => moveDay(1)}
            disabled={dayOffset >= MAX_DAY_OFFSET}
            accessibilityRole="button"
            accessibilityLabel="Следующий день"
          >
            <Ionicons
              name="chevron-forward"
              size={22}
              color={dayOffset >= MAX_DAY_OFFSET ? COLORS.text_muted : COLORS.text_primary}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScheduleList
        lessons={lessons}
        needTracking={dayOffset === 0 && selectedDate.getDay() !== 0}
        scheduleDate={selectedDate}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  title: {
    color: COLORS.text_primary,
    fontSize: 28,
    fontWeight: "700",
  },
  weekCard: {
    backgroundColor: COLORS.background_card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.divider,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  weekCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  weekType: {
    color: COLORS.text_primary,
    fontSize: 20,
    fontWeight: "600",
  },
  groupChip: {
    backgroundColor: COLORS.selection_background_card,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  groupChipText: {
    color: COLORS.accent,
    fontSize: 12,
    fontWeight: "600",
  },
  month: {
    color: COLORS.text_muted,
    fontSize: 12,
    marginTop: 12,
  },
  dayNavigation: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  dayArrow: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.selection_background_card,
    alignItems: "center",
    justifyContent: "center",
  },
  daysRow: {
    flexDirection: "row",
    gap: 6,
    flex: 1,
    marginHorizontal: 8,
  },
  dayChip: {
    flex: 1,
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.selection_background_card,
    alignItems: "center",
    justifyContent: "center",
  },
  dayChipActive: {
    backgroundColor: COLORS.accent,
  },
  dayName: {
    color: COLORS.text_secondary,
    fontSize: 12,
    fontWeight: "600",
  },
  dayNumber: {
    color: COLORS.text_primary,
    fontSize: 18,
    fontWeight: "600",
    marginTop: 1,
  },
  dayTextActive: {
    color: COLORS.accent_text,
  },
});
