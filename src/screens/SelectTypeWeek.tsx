import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import { COLORS } from "../style/style";
import { useAppStore } from "../services/appStore";
import ScreenWrapper from "../components/ScreenWrapper";

type WeekOption = "current" | "upper" | "lower";

const OPTIONS: { key: WeekOption; title: string; subtitle: string }[] = [
  {
    key: "current",
    title: "Текущая",
    subtitle: "Автоматически по календарю",
  },
  {
    key: "upper",
    title: "Верхняя",
    subtitle: "Показывать верхнюю неделю",
  },
  {
    key: "lower",
    title: "Нижняя",
    subtitle: "Показывать нижнюю неделю",
  },
];

export default function SelectTypeWeek() {
  const navigation = useNavigation<any>();
  const setTypeWeek = useAppStore((state) => state.setTypeWeek);
  const typeWeek = useAppStore((state) => state.typeWeek);
  const isChangedTypeWeek = useAppStore((state) => state.isChangedTypeWeek);

  const handleSelect = (option: WeekOption) => {
    setTypeWeek(option);
    navigation.goBack();
  };

  return (
    <ScreenWrapper>
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons
            name="chevron-back"
            size={24}
            color={COLORS.text_primary}
          />
        </TouchableOpacity>
        <Text style={styles.header}>Тип недели</Text>
      </View>

      <Text style={styles.description}>
        Выберите, какую неделю показывать в расписании.
      </Text>

      <View style={styles.options}>
        {OPTIONS.map((option) => {
          const isActive =
            option.key === "current"
              ? !isChangedTypeWeek
              : isChangedTypeWeek && typeWeek === option.key;

          return (
            <TouchableOpacity
              key={option.key}
              style={[styles.card, isActive && styles.cardActive]}
              onPress={() => handleSelect(option.key)}
              activeOpacity={0.8}
            >
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>{option.title}</Text>
                <Text style={styles.cardSubtitle}>{option.subtitle}</Text>
              </View>
              {isActive ? (
                <Ionicons
                  name="checkmark-circle"
                  size={22}
                  color={COLORS.accent}
                />
              ) : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 8,
  },
  header: {
    color: COLORS.text_primary,
    fontSize: 24,
    fontWeight: "700",
  },
  description: {
    color: COLORS.text_secondary,
    fontSize: 14,
    lineHeight: 20,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 20,
  },
  options: {
    marginHorizontal: 16,
    gap: 10,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background_card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.divider,
    padding: 16,
  },
  cardActive: {
    borderColor: COLORS.accent,
  },
  cardText: {
    flex: 1,
    paddingRight: 12,
  },
  cardTitle: {
    color: COLORS.text_primary,
    fontSize: 16,
    fontWeight: "600",
  },
  cardSubtitle: {
    color: COLORS.text_muted,
    fontSize: 13,
    marginTop: 4,
  },
});
