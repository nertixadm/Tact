import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";

import { COLORS } from "../style/style";
import ScreenWrapper from "../components/ScreenWrapper";
import AccentButton from "../components/AccentButton";

export default function WelcomePage() {
  const navigation = useNavigation<any>();

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.brand}>Tact</Text>

        <Text style={styles.headline}>
          Расписание,{"\n"}которое рядом.
        </Text>
        <Text style={styles.subtitle}>
          Tact — приложение расписания{"\n"}для студентов МГПК.
        </Text>

        <View style={styles.featureCard}>
          <View>
            <Text style={styles.featureTitle}>Пары и время</Text>
            <Text style={styles.featureText}>
              Ваш учебный день — в одном месте.
            </Text>
          </View>
          <View style={styles.divider} />
          <View>
            <Text style={styles.featureTitle}>Всё под рукой</Text>
            <Text style={styles.featureText}>
              Аудитории, преподаватели и тип недели.
            </Text>
          </View>
        </View>

        <View style={styles.spacer} />

        <Text style={styles.bottomHint}>
          Начни с выбора своей группы
        </Text>
        <AccentButton
          title="Выбрать группу"
          onPress={() => navigation.navigate("SelectionPage")}
        />
        <Text style={styles.footer}>
          Только нужные пары. Ничего лишнего.
        </Text>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  brand: {
    color: COLORS.accent,
    fontSize: 20,
    fontWeight: "700",
  },
  headline: {
    color: COLORS.text_primary,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginTop: 64,
  },
  subtitle: {
    color: COLORS.text_secondary,
    fontSize: 16,
    lineHeight: 22,
    marginTop: 14,
  },
  featureCard: {
    backgroundColor: COLORS.background_card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.divider,
    padding: 20,
    marginTop: 36,
  },
  featureTitle: {
    color: COLORS.text_primary,
    fontSize: 16,
    fontWeight: "600",
  },
  featureText: {
    color: COLORS.text_muted,
    fontSize: 14,
    lineHeight: 19,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.divider,
    marginVertical: 16,
  },
  spacer: {
    flex: 1,
    minHeight: 24,
  },
  bottomHint: {
    color: COLORS.text_secondary,
    fontSize: 13,
    textAlign: "center",
    marginBottom: 10,
  },
  footer: {
    color: COLORS.text_muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 10,
  },
});
