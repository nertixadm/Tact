import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import { COLORS } from "../style/style";
import ScreenWrapper from "../components/ScreenWrapper";

const DEVELOPER_URL = "https://github.com/nertixadm";

const TESTERS: string[] = [];

export default function Authors() {
  const navigation = useNavigation<any>();

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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
          <Text style={styles.header}>Авторы</Text>
        </View>

        <Text style={styles.sectionTitle}>Разработчик</Text>
        <TouchableOpacity
          style={styles.card}
          onPress={() => Linking.openURL(DEVELOPER_URL)}
          activeOpacity={0.8}
        >
          <View style={styles.logoBadge}>
            <Ionicons name="logo-github" size={18} color={COLORS.accent} />
          </View>
          <Text style={styles.personLink}>GitHub</Text>
          <Ionicons
            name="arrow-forward"
            size={20}
            color={COLORS.text_muted}
          />
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Тестировщики</Text>
        <View style={styles.card}>
          {TESTERS.length > 0 ? (
            TESTERS.map((name) => (
              <Text key={name} style={styles.person}>
                {name}
              </Text>
            ))
          ) : (
            <Text style={styles.empty}>Пока никого нет</Text>
          )}
        </View>

        <View style={styles.spacer} />
        <Text style={styles.footer}>Tact — расписание МГПК</Text>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  header: {
    color: COLORS.text_primary,
    fontSize: 24,
    fontWeight: "700",
  },
  sectionTitle: {
    color: COLORS.text_muted,
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginTop: 24,
    marginBottom: 8,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.background_card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.divider,
    padding: 16,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.selection_background_card,
    alignItems: "center",
    justifyContent: "center",
  },
  personLink: {
    flex: 1,
    color: COLORS.text_primary,
    fontSize: 16,
    fontWeight: "600",
  },
  person: {
    color: COLORS.text_primary,
    fontSize: 16,
  },
  empty: {
    color: COLORS.text_muted,
    fontSize: 15,
  },
  spacer: {
    flex: 1,
    minHeight: 24,
  },
  footer: {
    color: COLORS.text_muted,
    fontSize: 13,
    textAlign: "center",
    marginTop: 16,
  },
});
