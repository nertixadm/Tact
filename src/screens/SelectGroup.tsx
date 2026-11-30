import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";
import { Button, TextInput } from "react-native-paper";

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

interface GroupItem {
  id: string;
  name: string;
}

export default function SelectGroup() {
  const [searchQuery, setSearchQuery] = useState(""); // Текст, который пишет пользователь
  const [allItems, setAllItems] = useState<GroupItem[]>([]); // Полный список групп с сервера
  const [selectedItem, setSelectedItem] = useState<GroupItem>(); // Какую группу выбрали сейчас
  const [isLoading, setIsLoading] = useState(true); // Крутится ли загрузка списка
  const checkFirstStart = useAppStore((state) => state.checkFirstStart);
  const setIsShowLoadingPage = useAppStore(
    (state) => state.setIsShowLoadingPage,
  );

  const filteredItem = useMemo(() => {
    if (!searchQuery.trim()) return allItems;
    const lower = searchQuery.toLowerCase().trim();
    return allItems.filter((item) => item.name.toLowerCase().includes(lower));
  }, [allItems, searchQuery]);

  const handleOnPressed = (item: GroupItem) => {
    setSelectedItem(item);
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const r = await getRowDataFromXlsx();
        const formated: GroupItem[] = r.map((name, index) => ({
          id: `item-${index}`,
          name: name,
        }));
        setAllItems(formated);
      } catch (error) {
        // Список групп приходит из той же таблицы; без него выбор группы
        // невозможен, поэтому пользователю нужно сказать причину, а не показать
        // вечный «Нет доступных групп».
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

  if (isLoading) {
    return <LoadingPage></LoadingPage>;
  }

  return (
    <ScreenWrapper>
      <Text style={style.headerSelectionGroup}>Выберите группу</Text>
      <TextInput
        mode="outlined"
        style={style.searchInput}
        placeholder="Поиск группы…"
        value={searchQuery}
        onChangeText={setSearchQuery}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <FlatList
        data={filteredItem}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              style.itemCard,
              selectedItem?.id === item.id && style.selectedCard,
            ]}
            onPress={() => handleOnPressed(item)}
            activeOpacity={0.7}
          >
            <Text style={style.itemText}>{item.name}</Text>
          </TouchableOpacity>
        )}
        numColumns={2}
        columnWrapperStyle={style.columnWrapper}
        contentContainerStyle={style.listContent}
        ListEmptyComponent={
          <Text style={style.emptyText}>
            {searchQuery ? "Ничего не найдено" : "Нет доступных групп"}
          </Text>
        }
        showsVerticalScrollIndicator={false}
      />
      <Button
        mode="contained"
        style={style.selectButton}
        disabled={!selectedItem}
        onPress={async () => {
          if (!selectedItem) return;

          const group = selectedItem.name;
          const now = new Date();

          const settings = await loadAppSettings();

          setIsShowLoadingPage(true);
          try {
            await saveAppSettings(group, now, settings.url);
            await updateSchedulesDatabase();
            await checkFirstStart();
          } catch (error) {
            Alert.alert("Не удалось сохранить группу", errorMessage(error));
          } finally {
            setIsShowLoadingPage(false);
          }
        }}
      >
        Выбрать
      </Button>
    </ScreenWrapper>
  );
}

const style = StyleSheet.create({
  selectButton: {
    margin: 15,
    width: 150,
    alignSelf: "flex-end",
    borderRadius: 15,
  },
  searchInput: {
    margin: 20,
    backgroundColor: COLORS.background_card,
  },
  columnWrapper: {
    justifyContent: "space-between",
    marginHorizontal: 4,
  },
  itemCard: {
    flex: 1 / 2,
    maxWidth: "50%",
    backgroundColor: COLORS.background_card,
    borderRadius: 10,
    paddingVertical: 16,
    paddingHorizontal: 10,
    margin: 4,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.border,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    minHeight: 60,
  },
  selectedCard: {
    backgroundColor: COLORS.selection_background_card,
    borderWidth: 3,
  },
  itemText: {
    fontSize: 16,
    fontWeight: "500",
    color: COLORS.text_primary,
    textAlign: "center",
  },
  emptyText: {
    textAlign: "center",
    marginTop: 40,
    fontSize: 16,
    color: COLORS.text_muted,
  },
  headerSelectionGroup: {
    color: COLORS.text_primary,
    fontSize: 20,
    fontWeight: "bold",
    paddingLeft: 20,
  },
  listContent: {
    paddingHorizontal: 8,
    paddingBottom: 30,
  },
});
