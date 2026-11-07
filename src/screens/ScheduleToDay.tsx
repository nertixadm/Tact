import { useEffect, useCallback } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";

import { Header } from "../components/Header";
import { ScheduleList } from "../components/ScheduleList";
import { getTypeWeekText } from "../utils/utils";
import { useAppStore } from "../services/appStore";
import { useDatabase } from "../components/DatabaseContext";
import { StyleSheet } from "react-native";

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
    <LinearGradient
      colors={["#0f172a", "#4338ca"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={style.container}
    >
      <SafeAreaView style={style.container}>
        <Header text="Сегодня" typeWeek={weekTypeText} />
        <ScheduleList weekData={lesson} needTracking={true} />
      </SafeAreaView>
    </LinearGradient>
  );
}

const style = StyleSheet.create({
  container: {
    flex: 1,
  },
});
