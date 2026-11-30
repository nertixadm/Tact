import { useEffect, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";

import { Header } from "../components/Header";
import { ScheduleList } from "../components/ScheduleList";
import ScreenWrapper from "../components/ScreenWrapper";
import { getTypeWeekText } from "../utils/utils";
import { useAppStore } from "../services/appStore";
import { useDatabase } from "../components/DatabaseContext";

export default function ScheduleToDay() {
  const lesson = useAppStore((state) => state.schedulesToDay);

  const fetchSchedules = useAppStore((state) => state.fetchSchedules);
  const typeWeek = useAppStore((state) => state.typeWeekToDay);
  const weekTypeText = getTypeWeekText(typeWeek);

  const db = useDatabase();
  const setDbInstance = useAppStore((state) => state.setDbInstance);

  useFocusEffect(
    useCallback(() => {
      fetchSchedules();
    }, [fetchSchedules, typeWeek]),
  );

  useEffect(() => {
    setDbInstance(db);
  }, [db, setDbInstance]);

  return (
    <ScreenWrapper>
      <Header text="Сегодня" typeWeek={weekTypeText} />
      <ScheduleList weekData={lesson} needTracking={true} />
    </ScreenWrapper>
  );
}
