import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { COLORS } from "../style/style";

const DEVELOPERS = ["SenkoCode"];

const TESTERS: string[] = [];

export default function Authors() {
  const navigation = useNavigation<any>();

  return (
    <LinearGradient
      colors={["#0f172a", "#4338ca"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={style.container}
    >
      <SafeAreaView style={style.container}>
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
          <Text style={style.empty}>Пока никого</Text>
        )}

        <Text style={style.footer}>ClassMate — расписание МГПК</Text>
      </SafeAreaView>
    </LinearGradient>
  );
}

const style = StyleSheet.create({
  container: {
    flex: 1,
  },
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
    color: "#94A3B8",
    fontSize: 16,
    fontStyle: "italic",
    marginTop: 6,
    marginHorizontal: 22,
  },
  footer: {
    color: "#94A3B8",
    fontSize: 14,
    textAlign: "center",
    marginTop: "auto",
    marginBottom: 12,
  },
});
