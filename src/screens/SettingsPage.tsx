import { Alert, StyleSheet, Text, TouchableOpacity } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "react-native-paper";

import { COLORS } from "../style/style";

import { updateSchedulesDatabase } from "../services/googleSheetsParser";

import { loadAppSettings, saveAppSettings } from "../utils/settingsManager";
import { errorMessage } from "../utils/utils";
import { useAppStore } from "../services/appStore";
import ScreenWrapper from "../components/ScreenWrapper";

export default function SettingsPage() {
  const navigation = useNavigation<any>();
  const setIsShowLoadingPage = useAppStore(
    (state) => state.setIsShowLoadingPage,
  );
  const checkFirstStart = useAppStore((state) => state.checkFirstStart);

  return (
    <ScreenWrapper>
      <Text style={style.header}>Настройки</Text>
      <Button
        mode="contained"
        style={style.button}
        icon={(props) => (
          <Ionicons name="refresh" size={props.size} color={props.color} />
        )}
        onPress={() => {
          setIsShowLoadingPage(true);
          setTimeout(async () => {
            try {
              await updateSchedulesDatabase();
            } catch (error) {
              console.error("Ошибка обновления БД:", error);
              Alert.alert("Не удалось обновить расписание", errorMessage(error));
            } finally {
              setIsShowLoadingPage(false);
            }
          }, 50);
        }}
      >
        Обновить таблицу
      </Button>

      <Button
        mode="contained"
        style={style.button}
        icon={(props) => (
          <Ionicons name="create" size={props.size} color={props.color} />
        )}
        onPress={() => {
          navigation.navigate("InputURLTablePage");
        }}
      >
        Изменить таблицу
      </Button>

      <Button
        mode="contained"
        style={style.button}
        icon={(props) => (
          <Ionicons
            name="swap-horizontal"
            size={props.size}
            color={props.color}
          />
        )}
        onPress={() => {
          navigation.navigate("SelectTypeWeek");
        }}
      >
        Сменить тип недели
      </Button>

      <Button
        mode="contained"
        style={style.button}
        icon={(props) => (
          <Ionicons name="people" size={props.size} color={props.color} />
        )}
        onPress={async () => {
          try {
            const settings = await loadAppSettings();
            await saveAppSettings("", new Date(), settings.url);
            await checkFirstStart();
          } catch (error) {
            Alert.alert("Не удалось сбросить группу", errorMessage(error));
          }
        }}
      >
        Изменить группу
      </Button>

      <TouchableOpacity
        style={style.btnAuthor}
        onPress={() => {
          navigation.navigate("Authors");
        }}
      >
        <Text style={style.textAuthor}>Авторы</Text>
      </TouchableOpacity>
    </ScreenWrapper>
  );
}

const style = StyleSheet.create({
  button: {
    marginHorizontal: 10,
    marginVertical: 5,
  },
  header: {
    color: COLORS.text_primary,
    fontWeight: "800",
    marginHorizontal: 22,
    fontSize: 23,
    marginVertical: 20,
  },
  textAuthor: {
    color: COLORS.text_primary,
  },
  btnAuthor: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: "center",
    paddingVertical: 18,
  },
});
