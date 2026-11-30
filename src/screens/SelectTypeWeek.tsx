import { Text, StyleSheet } from "react-native";
import { Button } from "react-native-paper";
import { COLORS } from "../style/style";
import { useNavigation } from "@react-navigation/native";
import { useAppStore } from "../services/appStore";
import ScreenWrapper from "../components/ScreenWrapper";

export default function SelectTypeWeek() {
  const setTypeWeek = useAppStore((state) => state.setTypeWeek);
  const navigation = useNavigation();
  const handleSelect = (type: "current" | "lower" | "upper") => {
    setTypeWeek(type);
    (navigation as any).navigate("MainTabs", {
      screen: "ScheduleToDay",
    });
  };

  return (
    <ScreenWrapper>
      <Text style={style.header}>Выберите тип недели</Text>
      <Button
        mode="contained"
        style={style.button}
        onPress={() => {
          handleSelect("current");
        }}
      >
        Текущая
      </Button>
      <Button
        mode="contained"
        style={style.button}
        onPress={() => {
          handleSelect("upper");
        }}
      >
        Верхняя
      </Button>
      <Button
        mode="contained"
        style={style.button}
        onPress={() => {
          handleSelect("lower");
        }}
      >
        Нижняя
      </Button>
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
});
