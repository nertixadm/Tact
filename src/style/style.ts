import { MD3DarkTheme, MD3Theme } from "react-native-paper";

export const COLORS = {
    primary : "#12063a",
    secondary : "#141415",
    border : "#6366F1",
    text_primary : "#ffffff",
    text_secondary : "#6366F1",
    background : "#0f172a",
    background_card : "#141415",
    selection_background_card : "#347991",
    border_active : "#4b4eff",
    text_muted : "#94A3B8"
}

// Тёмная тема Material Design 3, собранная из палитры COLORS
export const appTheme: MD3Theme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: COLORS.border,
        background: COLORS.background,
        surface: COLORS.background_card,
        surfaceVariant: COLORS.background_card,
        onBackground: COLORS.text_primary,
        onSurface: COLORS.text_primary,
        onSurfaceVariant: COLORS.text_muted,
        outline: COLORS.border,
    },
};
