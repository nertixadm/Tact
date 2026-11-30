import React from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView, Edge } from "react-native-safe-area-context";

import { appTheme } from "../style/style";

interface ScreenWrapperProps {
  children: React.ReactNode;
  // Какие края защищать инсетами; по умолчанию — все
  edges?: readonly Edge[];
}

// Общая обёртка экрана: фон темы + безопасные области
export default function ScreenWrapper({ children, edges }: ScreenWrapperProps) {
  return (
    <SafeAreaView style={styles.container} edges={edges}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: appTheme.colors.background,
  },
});
