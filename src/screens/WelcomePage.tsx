import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Button } from "react-native-paper";

import { COLORS } from "../style/style";
import ScreenWrapper from "../components/ScreenWrapper";

export default function WelcomePage() {
  const navigation = useNavigation<any>();

  return (
    <ScreenWrapper>
      <Text style={style.welcome_Header}>
        Добро пожаловать в ClassMate — цифрового помощника студентов МГПК.
      </Text>
      <Text style={style.welcome_Text}>
        Приложение создано специально для того, чтобы вы всегда были в курсе
        своего расписания: названия пар, преподаватели, кабинеты и время
        занятий — всё собрано в одном удобном приложении.
      </Text>
      <Text style={style.welcome_Text}>
        ClassMate помогает организовать учебный день, избавляя от бумажных
        расписаний и путаницы. Просто открой приложение — и ты точно знаешь,
        куда идти и что тебя ждёт.
      </Text>
      <View
        style={{
          flex: 1,
          alignItems: "flex-end",
          justifyContent: "flex-end",
        }}
      />
      <Button
        mode="contained"
        style={style.welcome_Button}
        onPress={() => {
          navigation.navigate("SelectionPage");
        }}
      >
        Далее
      </Button>
    </ScreenWrapper>
  );
}

const style = StyleSheet.create({
  welcome_Header: {
    color: COLORS.text_primary,
    fontSize: 20,
    padding: 15,
  },
  welcome_Text: {
    color: COLORS.text_primary,
    fontSize: 17,
    paddingStart: 15,
    paddingEnd: 15,
    paddingBottom: 5,
  },
  welcome_Button: {
    margin: 15,
    width: 150,
    alignSelf: "flex-end",
    borderRadius: 15,
  },
});
