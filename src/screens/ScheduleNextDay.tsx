import { useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";

import { Header } from "../components/Header";
import { ScheduleList } from "../components/ScheduleList";
import ScreenWrapper from "../components/ScreenWrapper";
import { getTypeWeekText } from "../utils/utils";
import { useAppStore } from "../services/appStore";

export default function ScheduleNextDay() {
  const lesson = useAppStore((state) => state.scheduleNextDay);

  const fetchSchedules = useAppStore((state) => state.fetchSchedules);
  const typeWeek = useAppStore((state) => state.typeWeekNextDay);
  const weekTypeText = getTypeWeekText(typeWeek);

  useFocusEffect(
    useCallback(() => {
      fetchSchedules();
    }, [fetchSchedules, typeWeek]),
  );

  return (
    <ScreenWrapper>
      <Header text="Завтра" typeWeek={weekTypeText} />
      <ScheduleList weekData={lesson} needTracking={false} />
    </ScreenWrapper>
  );
}
