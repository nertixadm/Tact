import { MD3DarkTheme, MD3Theme } from "react-native-paper";

// Палитра из макета Tact: тёмно-зелёный фон, карточки на тон светлее,
// лаймовый акцент для кнопок, активных элементов и выделения пар.
export const COLORS = {
    primary : "#D3EF89",
    secondary : "#1C2721",
    border : "#324136",
    text_primary : "#F5F8F2",
    text_secondary : "#B9C7BA",
    background : "#171E19",
    background_card : "#222F27",
    selection_background_card : "#2A3A2F",
    border_active : "#D3EF89",
    text_muted : "#919F92",
    accent : "#D3EF89",
    accent_pressed : "#BBD67A",
    accent_text : "#17210F",
    tab_bar : "#1C2721",
    divider : "#2A3A2F",
    schedule_past : "#E86A6A",
    schedule_current : "#D3EF89",
    schedule_future : "#78C7E8",
}

// Тёмная тема Material Design 3, собранная из палитры COLORS
export const appTheme: MD3Theme = {
    ...MD3DarkTheme,
    colors: {
        ...MD3DarkTheme.colors,
        primary: COLORS.accent,
        onPrimary: COLORS.accent_text,
        primaryContainer: COLORS.selection_background_card,
        onPrimaryContainer: COLORS.accent,
        secondary: COLORS.accent,
        onSecondary: COLORS.accent_text,
        background: COLORS.background,
        surface: COLORS.background_card,
        surfaceVariant: COLORS.background_card,
        onBackground: COLORS.text_primary,
        onSurface: COLORS.text_primary,
        onSurfaceVariant: COLORS.text_secondary,
        outline: COLORS.border,
        outlineVariant: COLORS.divider,
        error: "#FF8A80",
    },
};
