import { useCallback, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { TextInput } from "react-native-paper";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS } from "../style/style";
import ScreenWrapper from "../components/ScreenWrapper";
import AccentButton from "../components/AccentButton";
import { updateSchedulesDatabase } from "../services/googleSheetsParser";
import { loadAppSettings, saveAppSettings } from "../utils/settingsManager";
import { errorMessage, isGoogleSheetsUrl } from "../utils/utils";
import { useAppStore } from "../services/appStore";

export default function SettingsPage() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const typeWeek = useAppStore((state) => state.typeWeek);

  const [url, setUrl] = useState("");
  const [group, setGroup] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      loadAppSettings()
        .then((settings) => {
          if (!isActive) return;
          setUrl(settings.url);
          setGroup(settings.group);
        })
        .catch(() => {
          if (!isActive) return;
          setGroup("");
        });

      return () => {
        isActive = false;
      };
    }, []),
  );

  const weekLabel = typeWeek === "upper" ? "верхняя" : "нижняя";

  const handleSaveUrl = async () => {
    if (!isGoogleSheetsUrl(url)) {
      Alert.alert("Ошибка", "Неверный формат URL.", [{ text: "Ок" }]);
      return;
    }

    setIsSaving(true);
    try {
      const settings = await loadAppSettings();
      const nextSettings = {
        ...settings,
        url,
      };
      await updateSchedulesDatabase(nextSettings);
      await saveAppSettings(settings.group, new Date(), url);
      Alert.alert("Готово", "Расписание обновлено.", [{ text: "Ок" }]);
    } catch (error) {
      Alert.alert("Не удалось сохранить ссылку", errorMessage(error), [
        { text: "Ок" },
      ]);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScreenWrapper>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 16, 28) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Настройки</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Своё расписание</Text>
          <Text style={styles.cardDescription}>
            Добавьте ссылку на своё расписание
          </Text>

          <Text style={styles.inputLabel}>Ссылка на расписание</Text>
          <TextInput
            mode="outlined"
            dense
            value={url}
            onChangeText={setUrl}
            placeholder="Вставить ссылку"
            placeholderTextColor={COLORS.text_muted}
            autoCapitalize="none"
            autoCorrect={false}
            textColor={COLORS.text_primary}
            outlineColor={COLORS.border}
            activeOutlineColor={COLORS.accent}
            style={styles.urlInput}
            outlineStyle={styles.urlOutline}
            contentStyle={styles.urlContent}
          />

          <AccentButton
            title={isSaving ? "Сохраняем…" : "Сохранить ссылку"}
            onPress={handleSaveUrl}
            disabled={isSaving}
            style={styles.saveButton}
          />
        </View>

        <TouchableOpacity
          style={styles.rowCard}
          onPress={() => navigation.navigate("SelectTypeWeek")}
          activeOpacity={0.8}
        >
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Сменить тип недели</Text>
            <Text style={styles.rowSubtitle}>
              Сейчас — {weekLabel} неделя
            </Text>
          </View>
          <Ionicons
            name="arrow-forward"
            size={20}
            color={COLORS.text_muted}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.rowCard}
          onPress={() => navigation.navigate("SelectGroup")}
          activeOpacity={0.8}
        >
          <View style={styles.rowText}>
            <Text style={styles.rowTitle}>Сменить группу</Text>
            <Text style={styles.rowSubtitle}>
              Ваша группа — {group || "не выбрана"}
            </Text>
          </View>
          <Ionicons
            name="arrow-forward"
            size={20}
            color={COLORS.text_muted}
          />
        </TouchableOpacity>

        <View style={styles.spacer} />

        <TouchableOpacity
          style={styles.rowCard}
          onPress={() => navigation.navigate("Authors")}
          activeOpacity={0.8}
        >
          <Text style={styles.rowTitle}>Авторы</Text>
          <Ionicons
            name="arrow-forward"
            size={20}
            color={COLORS.text_muted}
          />
        </TouchableOpacity>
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
  title: {
    color: COLORS.text_primary,
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 16,
  },
  card: {
    backgroundColor: COLORS.background_card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.divider,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: {
    color: COLORS.text_primary,
    fontSize: 18,
    fontWeight: "600",
  },
  cardDescription: {
    color: COLORS.text_muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
  },
  inputLabel: {
    color: COLORS.text_muted,
    fontSize: 12,
    marginTop: 14,
    marginBottom: 6,
  },
  urlInput: {
    backgroundColor: COLORS.selection_background_card,
  },
  urlOutline: {
    borderRadius: 12,
  },
  urlContent: {
    fontSize: 13,
  },
  saveButton: {
    marginTop: 12,
  },
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background_card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.divider,
    padding: 16,
    marginBottom: 10,
  },
  rowText: {
    flex: 1,
    paddingRight: 12,
  },
  rowTitle: {
    color: COLORS.text_primary,
    fontSize: 16,
    fontWeight: "600",
  },
  rowSubtitle: {
    color: COLORS.text_muted,
    fontSize: 13,
    marginTop: 4,
  },
  spacer: {
    flex: 1,
    minHeight: 16,
  },
});
