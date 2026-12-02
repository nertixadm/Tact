import { Ionicons } from "@expo/vector-icons";
import { StyleProp, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";

import { COLORS } from "../style/style";

interface AccentButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

// Лаймовая кнопка из макета: тёмный текст по центру, стрелка справа.
export default function AccentButton({
  title,
  onPress,
  disabled = false,
  style,
}: AccentButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.buttonDisabled, style]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Ionicons
          name="arrow-forward"
          size={20}
          color={COLORS.accent_text}
          style={styles.icon}
        />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.accent,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  content: {
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: COLORS.accent_text,
    fontSize: 16,
    fontWeight: "700",
  },
  icon: {
    position: "absolute",
    right: 0,
  },
});
