import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { TextInput } from "react-native-paper";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { COLORS } from "../style/style";
import {
  getRowDataFromXlsx,
  updateSchedulesDatabase,
} from "../services/googleSheetsParser";
import LoadingPage from "./LoadingPage";
import { loadAppSettings, saveAppSettings } from "../utils/settingsManager";
import { errorMessage } from "../utils/utils";
import { useAppStore } from "../services/appStore";
import ScreenWrapper from "../components/ScreenWrapper";
import AccentButton from "../components/AccentButton";

interface GroupItem {
  id: string;
  name: string;
}

export default function SelectGroup() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState("");
  const [allItems, setAllItems] = useState<GroupItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<GroupItem>();
  const [isLoading, setIsLoading] = useState(true);

  const checkFirstStart = useAppStore((state) => state.checkFirstStart);
  const isFirstStart = useAppStore((state) => state.isFirstStart);
  const setIsShowLoadingPage = useAppStore(
    (state) => state.setIsShowLoadingPage,
  );

  const filteredItem = useMemo(() => {
    if (!searchQuery.trim()) return allItems;
    const lower = searchQuery.toLowerCase().trim();
    return allItems.filter((item) => item.name.toLowerCase().includes(lower));
  }, [allItems, searchQuery]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const r = await getRowDataFromXlsx();
        const formatted: GroupItem[] = r.map((name, index) => ({
          id: `item-${index}`,
          name,
        }));
        setAllItems(formatted);
      } catch (error) {
        Alert.alert(
          "Не удалось загрузить список групп",
          errorMessage(error),
          [{ text: "Повторить", onPress: () => loadData() }, { text: "Ок" }],
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const handleContinue = async () => {
    if (!selectedItem) return;

    const wasFirstStart = isFirstStart;
    const settings = await loadAppSettings();

    setIsShowLoadingPage(true);
    try {
      const nextSettings = {
        ...settings,
        group: selectedItem.name,
      };
      await updateSchedulesDatabase(nextSettings);
      await saveAppSettings(selectedItem.name, new Date(), settings.url);
      await checkFirstStart();

      // При смене группы из настроек возвращаемся назад; при первом
      // запуске корневой навигатор сам переключится на основное приложение.
      if (!wasFirstStart && navigation.canGoBack()) {
        navigation.goBack();
      }
    } catch (error) {
      Alert.alert("Не удалось сохранить группу", errorMessage(error));
    } finally {
      setIsShowLoadingPage(false);
    }
  };

  if (isLoading) {
    return <LoadingPage />;
  }

  return (
    <ScreenWrapper>
      <View style={styles.topRow}>
        {isFirstStart === false ? (
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons
              name="chevron-back"
              size={24}
              color={COLORS.text_primary}
            />
          </TouchableOpacity>
        ) : null}
        <Text style={styles.brand}>Tact</Text>
      </View>

      <Text style={styles.title}>Выберите группу</Text>

      <View style={styles.listCard}>
        <TextInput
          mode="outlined"
          dense
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Найти группу"
          placeholderTextColor={COLORS.text_muted}
          autoCapitalize="none"
          autoCorrect={false}
          left={
            <TextInput.Icon icon="magnify" color={COLORS.text_muted} size={20} />
          }
          textColor={COLORS.text_primary}
          outlineColor={COLORS.border}
          activeOutlineColor={COLORS.accent}
          style={styles.searchInput}
          outlineStyle={styles.searchOutline}
          contentStyle={styles.searchContent}
        />

        <FlatList
          data={filteredItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          style={styles.list}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isSelected = selectedItem?.id === item.id;
            return (
              <TouchableOpacity
                style={[styles.itemCard, isSelected && styles.selectedCard]}
                onPress={() => setSelectedItem(item)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.itemText,
                    isSelected && styles.selectedItemText,
                  ]}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {searchQuery ? "Ничего не найдено" : "Нет доступных групп"}
            </Text>
          }
        />
      </View>

      <View
        style={[
          styles.bottom,
          { paddingBottom: Math.max(insets.bottom + 8, 20) },
        ]}
      >
        <Text style={styles.bottomHint}>
          Всё готово — осталось выбрать группу
        </Text>
        <AccentButton
          title="Продолжить"
          onPress={handleContinue}
          disabled={!selectedItem}
        />
        <Text style={styles.footer}>Только нужные пары. Ничего лишнего.</Text>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginHorizontal: 16,
    marginTop: 8,
  },
  brand: {
    color: COLORS.accent,
    fontSize: 20,
    fontWeight: "700",
  },
  title: {
    color: COLORS.text_primary,
    fontSize: 28,
    fontWeight: "700",
    marginHorizontal: 16,
    marginTop: 16,
  },
  listCard: {
    flex: 1,
    backgroundColor: COLORS.background_card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.divider,
    marginHorizontal: 16,
    marginTop: 20,
    padding: 12,
  },
  searchInput: {
    backgroundColor: COLORS.selection_background_card,
    marginBottom: 10,
  },
  searchOutline: {
    borderRadius: 12,
  },
  searchContent: {
    fontSize: 14,
  },
  list: {
    flex: 1,
  },
  columnWrapper: {
    gap: 8,
  },
  listContent: {
    gap: 8,
    paddingBottom: 4,
  },
  itemCard: {
    flex: 1,
    maxWidth: "48.5%",
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.selection_background_card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  selectedCard: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  itemText: {
    color: COLORS.text_primary,
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },
  selectedItemText: {
    color: COLORS.accent_text,
  },
  emptyText: {
    color: COLORS.text_muted,
    fontSize: 15,
    textAlign: "center",
    marginTop: 24,
  },
  bottom: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  bottomHint: {
    color: COLORS.text_secondary,
    fontSize: 13,
    textAlign: "center",
    marginBottom: 10,
  },
  footer: {
    color: COLORS.text_muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 10,
  },
});
