import { LinearGradient } from "expo-linear-gradient";
import { COLORS } from "../style/style";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  View,
  TextInput,
  TouchableOpacity,
  Text,
  Platform,
  StyleSheet,
} from "react-native";
import { isGoogleSheetsUrl, errorMessage } from "../utils/utils";
import {
  DEFAULT_TABLE_URL,
  loadAppSettings,
  saveAppSettings,
} from "../utils/settingsManager";
import { useNavigation } from "@react-navigation/native";
import { updateSchedulesDatabase } from "../services/googleSheetsParser";
import { useAppStore } from "../services/appStore";
import { Alert } from "react-native";

export default function InputURLTablePage() {
  const navigation = useNavigation();
  const setIsShowLoadingPage = useAppStore(
    (state) => state.setIsShowLoadingPage,
  );
  const [text, setText] = useState("");
  const [isFocused, setIsFocused] = useState(false);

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
    <LinearGradient
      colors={["#0f172a", "#4338ca"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <View style={styles.formContainer}>
          <TextInput
            style={[
              styles.input,
              isFocused && styles.inputFocused,
            ]}
            placeholder="Введите ссылку на таблицу..."
            placeholderTextColor="#94A3B8"
            value={text}
            onChangeText={setText}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
          />

          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.8}
            onPress={handleSubmit}
          >
            <Text style={styles.buttonText}>Продолжить</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.button}
            activeOpacity={0.8}
            onPress={() => {
              setText(DEFAULT_TABLE_URL);
            }}
          >
            <Text style={styles.buttonText}>Выбрать автоматически</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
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
  input: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: "#1E293B",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  inputFocused: {
    borderColor: "#6366F1",
    borderWidth: 1.5,
  },
  button: {
    height: 52,
    backgroundColor: "#6366F1",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
});
