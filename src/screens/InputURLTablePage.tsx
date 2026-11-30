import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  View,
  Platform,
  StyleSheet,
} from "react-native";
import { Button, TextInput } from "react-native-paper";
import { isGoogleSheetsUrl, errorMessage } from "../utils/utils";
import {
  DEFAULT_TABLE_URL,
  loadAppSettings,
  saveAppSettings,
} from "../utils/settingsManager";
import { useNavigation } from "@react-navigation/native";
import { updateSchedulesDatabase } from "../services/googleSheetsParser";
import { useAppStore } from "../services/appStore";
import ScreenWrapper from "../components/ScreenWrapper";

export default function InputURLTablePage() {
  const navigation = useNavigation();
  const setIsShowLoadingPage = useAppStore(
    (state) => state.setIsShowLoadingPage,
  );
  const [text, setText] = useState("");

  const handleSubmit = () => {
    if (!isGoogleSheetsUrl(text)) {
      Alert.alert("Ошибка", "Неверный формат URL.", [{ text: "Ок" }]);
      return;
    }

    setIsShowLoadingPage(true);
    setTimeout(async () => {
      try {
        const settings = await loadAppSettings();
        if (settings.lastUpdate == null) settings.lastUpdate = "";
        await saveAppSettings(settings.group, settings.lastUpdate, text);
        await updateSchedulesDatabase();
        setIsShowLoadingPage(false);
        navigation.goBack();
      } catch (error) {
        console.error("Ошибка применения ссылки:", error);
        setIsShowLoadingPage(false);
        Alert.alert("Не удалось применить ссылку", errorMessage(error), [
          { text: "Ок" },
        ]);
      }
    }, 50);
  };

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <View style={styles.formContainer}>
          <TextInput
            mode="outlined"
            label="Ссылка на таблицу"
            placeholder="Введите ссылку на таблицу…"
            value={text}
            onChangeText={setText}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Button mode="contained" onPress={handleSubmit}>
            Продолжить
          </Button>
          <Button
            mode="contained"
            onPress={() => {
              setText(DEFAULT_TABLE_URL);
            }}
          >
            Выбрать автоматически
          </Button>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  formContainer: {
    gap: 16,
  },
});
