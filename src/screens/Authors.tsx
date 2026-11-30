import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import { COLORS } from "../style/style";
import ScreenWrapper from "../components/ScreenWrapper";

const DEVELOPERS = ["SenkoCode"];

const TESTERS: string[] = [];

export default function Authors() {
  const navigation = useNavigation<any>();

  return (
    <ScreenWrapper>
      <View style={style.headerRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="chevron-back" size={26} color={COLORS.text_primary} />
        </TouchableOpacity>
        <Text style={style.header}>Авторы</Text>
      </View>

      <Text style={style.sectionTitle}>Разработчик</Text>
      {DEVELOPERS.map((name) => (
        <Text key={name} style={style.person}>
          {name}
        </Text>
      ))}

      <Text style={style.sectionTitle}>Тестировщики</Text>
      {TESTERS.length > 0 ? (
        TESTERS.map((name) => (
          <Text key={name} style={style.person}>
            {name}
          </Text>
        ))
      ) : (
        <Text style={style.empty}>Пока никого нет</Text>
      )}

      <Text style={style.footer}>ClassMate — расписание МГПК</Text>
    </ScreenWrapper>
  );
}

const style = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  header: {
    color: COLORS.text_primary,
    fontSize: 23,
    fontWeight: "800",
  },
  sectionTitle: {
    color: COLORS.text_secondary,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginTop: 18,
    marginHorizontal: 22,
  },
  person: {
    color: COLORS.text_primary,
    fontSize: 17,
    marginTop: 6,
    marginHorizontal: 22,
  },
  empty: {
    color: COLORS.text_muted,
    fontSize: 16,
    fontStyle: "italic",
    marginTop: 6,
    marginHorizontal: 22,
  },
  footer: {
    color: COLORS.text_muted,
    fontSize: 14,
    textAlign: "center",
    marginTop: "auto",
    marginBottom: 12,
  },
});
