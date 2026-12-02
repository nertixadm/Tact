import { memo, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { ScheduleItem } from "../types/models";
import { COLORS } from "../style/style";
import { CustomProgressBar } from "./ProgressBar";
import { getScheduleState } from "../utils/utils";

const { width } = Dimensions.get("window");

interface ScheduleListProps {
  lessons: ScheduleItem[];
  needTracking: boolean;
  scheduleDate: Date;
}

interface LessonRowProps {
  item: ScheduleItem;
  index: number;
  needTracking: boolean;
  scheduleDate: Date;
  timeTick: number;
}

function splitLessonTime(time: string): { start: string; end: string } {
  const ranges = time.replace(/\s/g, "").split("|").filter(Boolean);
  const first = ranges[0] ?? "";
  const last = ranges[ranges.length - 1] ?? first;

  return {
    start: first.split("-")[0] ?? "",
    end: last.split("-")[1] ?? "",
  };
}

const LessonRow = memo(({ item, index, needTracking, scheduleDate, timeTick }: LessonRowProps) => {
  void timeTick;
  const scheduleState = getScheduleState(item.time, scheduleDate);
  const isActive = scheduleState === "current";
  const { start, end } = splitLessonTime(item.time);

  const translateX = useRef(new Animated.Value(-width)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    translateX.setValue(-width);
    opacity.setValue(0);

    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: 280,
        delay: index * 35,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        delay: index * 35,
        useNativeDriver: true,
      }),
    ]).start();
  }, [item.id, index, opacity, translateX]);

  return (
    <Animated.View
      style={{
        opacity,
        transform: [{ translateX }],
      }}
    >
      <View style={styles.row}>
        <View style={styles.timeColumn}>
          <Text style={[styles.timeStart, isActive && styles.timeActive]}>
            {start}
          </Text>
          <Text style={styles.timeEnd}>{end}</Text>
        </View>

        <View
          style={[
            styles.accentLine,
            scheduleState === "past" && styles.accentLinePast,
            scheduleState === "current" && styles.accentLineCurrent,
            scheduleState === "future" && styles.accentLineFuture,
          ]}
        />

        <View style={styles.infoColumn}>
          <Text style={styles.subject}>{item.subject}</Text>
          {item.room ? (
            <View style={styles.metaRow}>
              <Ionicons name="location-outline" size={14} color={COLORS.text_secondary} />
              <Text style={styles.room}>{item.room}</Text>
            </View>
          ) : null}
          {item.teacher ? (
            <View style={styles.metaRow}>
              <Ionicons name="person-outline" size={14} color={COLORS.text_muted} />
              <Text style={styles.teacher}>{item.teacher}</Text>
            </View>
          ) : null}
          {isActive ? <CustomProgressBar timeRange={item.time} /> : null}
        </View>
      </View>
    </Animated.View>
  );
});

LessonRow.displayName = "LessonRow";

export const ScheduleList = memo(({ lessons, needTracking, scheduleDate }: ScheduleListProps) => {
  const [timeTick, setTimeTick] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setTimeTick(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <FlatList
      data={lessons}
      keyExtractor={(item) => item.id.toString()}
      style={styles.list}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      renderItem={({ item, index }) => (
        <LessonRow
          item={item}
          index={index}
          needTracking={needTracking}
          scheduleDate={scheduleDate}
          timeTick={timeTick}
        />
      )}
      ListEmptyComponent={
        <Text style={styles.emptyText}>На этот день пар нет</Text>
      }
      ListFooterComponent={
        lessons.length > 4 ? (
          <View style={styles.scrollHint}>
            <Ionicons name="arrow-down" size={14} color={COLORS.text_muted} />
            <Text style={styles.scrollHintText}>Листайте вниз</Text>
          </View>
        ) : null
      }
    />
  );
});

ScheduleList.displayName = "ScheduleList";

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  listContent: {
    paddingTop: 8,
    paddingBottom: 52,
    flexGrow: 1,
  },
  row: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  timeColumn: {
    width: 52,
    marginRight: 10,
    paddingTop: 1,
  },
  timeStart: {
    color: COLORS.text_primary,
    fontSize: 15,
    fontWeight: "600",
  },
  timeActive: {
    color: COLORS.accent,
  },
  timeEnd: {
    color: COLORS.text_muted,
    fontSize: 12,
    marginTop: 3,
  },
  accentLine: {
    width: 3,
    borderRadius: 2,
    marginRight: 14,
    backgroundColor: COLORS.schedule_future,
  },
  accentLinePast: {
    backgroundColor: COLORS.schedule_past,
  },
  accentLineCurrent: {
    backgroundColor: COLORS.schedule_current,
  },
  accentLineFuture: {
    backgroundColor: COLORS.schedule_future,
  },
  infoColumn: {
    flex: 1,
    paddingTop: 1,
  },
  subject: {
    color: COLORS.text_primary,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 20,
  },
  room: {
    color: COLORS.text_secondary,
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  teacher: {
    color: COLORS.text_muted,
    fontSize: 13,
    lineHeight: 18,
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    columnGap: 6,
    marginTop: 4,
  },
  emptyText: {
    color: COLORS.text_muted,
    fontSize: 15,
    textAlign: "center",
    marginTop: 40,
    paddingHorizontal: 20,
  },
  scrollHint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 4,
    marginBottom: 12,
  },
  scrollHintText: {
    color: COLORS.text_muted,
    fontSize: 12,
  },
});
