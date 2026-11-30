import { ActivityIndicator, StyleSheet, View } from "react-native";

import { appTheme } from "../style/style";
import ScreenWrapper from "../components/ScreenWrapper";

export default function LoadingPage() {
  return (
    <ScreenWrapper>
      <View style={style.loader}>
        <ActivityIndicator size="large" color={appTheme.colors.primary} />
      </View>
    </ScreenWrapper>
  );
}

const style = StyleSheet.create({
  loader: {
    justifyContent: "center",
    alignItems: "center",
    flex: 1,
  },
});
