# AGENTS.md — ClassMate

## Главное про Expo

**Expo HAS CHANGED.** Перед тем как писать код, читаю точную версию документации:
https://docs.expo.dev/versions/v57.0.0/ — а не «по памяти» и не свежие/beta-статьи.
SDK здесь **57**, и часть API в нём порезана на под-модули (см. «Ловушки» ниже).

---

## Что это за проект

**ClassMate** — мобильное приложение расписания занятий студентов МГПК
(`app.json`: name `ClassMate`, slug `classmate`, version `2.0.1`, Android package
`com.senkocode.classmate`).

Идея потока данных одна: **Google-таблица расписания → XLSX → SQLite → UI**.
Сервера своего нет вообще; источник истины — публичная таблица, которую пользователь
может заменить своей ссылкой.

Интерфейс только тёмный (`userInterfaceStyle: "dark"`), весь текст и комментарии — **русские**.

## Стек

| Что | Версия | Примечание |
|---|---|---|
| expo | `~57.0.16` (установлен 57.0.31) | managed-ish workflow, но нативные папки на месте |
| react / react-native | 19.2.3 / 0.86.3 | |
| typescript | `~6.0.3`, `strict: true`, base — `expo/tsconfig.base` | |
| навигация | React Navigation 7 (`native-stack` + `bottom-tabs`) | **Expo Router нет**, корень — `App.tsx` |
| состояние | zustand 5 | один стор `src/services/appStore.ts` |
| БД | `expo-sqlite` | файл `schedule.db`, режим WAL |
| парсинг | `xlsx` (SheetJS) | ставится с CDN-tarball, **не из npm-реестра** |
| файлы | `expo-file-system/legacy` | импорт именно `/legacy` |
| настройки пользователя | `@react-native-async-storage/async-storage` | |
| UI-каркас | `react-native-paper` 5 (Material Design 3, `PaperProvider` + `appTheme`) | иконки Paper берёт сам из `@expo/vector-icons` |
| UI-мелочи | `@expo/vector-icons`, `expo-splash-screen` | |

Линтеров и форматтеров в проекте **нет** (ни ESLint, ни Prettier).
Тесты — jest + jest-expo (`jest.config.js`, пресет `jest-expo`, трансформ через
`babel.config.js` + `babel-preset-expo`), только чистая логика без рендера
компонентов. Тестовые файлы лежат в `src/**/__tests__/*.test.ts`.
Автоматические проверки — типы и тесты.

## Команды

```bash
npm start          # expo start
npm run android    # expo run:android
npm run ios        # expo run:ios
npm run web        # expo start --web

npm test           # jest — юнит-тесты чистой логики (src/**/__tests__)
npm run typecheck  # tsc --noEmit
```

`npx tsc --noEmit` на текущем состоянии дерева проходит чисто (exit 0).

Сборки — через EAS (`eas.json`): профили `development` (dev client, internal),
`preview` (internal), `production` (autoIncrement, **APK**, не AAB).
`appVersionSource: remote` — номер версии берёт EAS, локально в `app.json` его руками не поднимаю.

## Структура

```
App.tsx                  корень: SafeAreaProvider → PaperProvider → DatabaseProvider →
                         NavigationContainer → два стека
index.ts                 registerRootComponent(App)
app.json / eas.json      конфиг Expo и EAS
android/                 нативная папка (в .gitignore, генерируется prebuild — руками не правлю)
src/
  screens/               страницы: Welcome, SelectGroup, ScheduleToDay, ScheduleNextDay,
                         ScheduleWeekly, SettingsPage, SelectTypeWeek, InputURLTablePage,
                         LoadingPage, Authors
  components/            Header, ScheduleList (+ LessonCard), ProgressBar, DatabaseContext,
                         ScreenWrapper
  services/              appStore (zustand), dataBaseServices (SQLite), googleSheetsParser
  utils/                 utils (дни/типы недель/время/URL), settingsManager (AsyncStorage),
                         convertDbToUI (группировка + таблицы времени)
  types/models.ts        все контракты (ScheduleItem, DataBaseScheduleItem, Settings, WeekType)
  navigation/types.ts    BottomTabParamList
  style/style.ts         COLORS + appTheme (MD3DarkTheme, собрана из COLORS)
```

### Навигация

Два взаимоисключающих стека в `App.tsx`, переключаются по `isFirstStart`:

- **Онбординг:** `WelcomePage` → `SelectionPage` (это `SelectGroup`).
- **Основа:** `MainTabs` (4 таба: Сегодня / Завтра / Неделя / Настройки) + модалки
  `SelectTypeWeek`, `InputURLTablePage`, `Authors`. `gestureEnabled: false` на табах.

Тип недели меняется из двух мест — из `Header` (пилюля с названием недели) и из настроек;
навигация внутрь таба делается как `navigate("MainTabs", { screen: "ScheduleToDay" })`.

`isFirstStart` — **`boolean | null`**, где `null` означает «настройки ещё не прочитаны».
Пока он `null`, рендерится `LoadingPage`: булев `false` на первом рендере отправлял
свежего пользователя в основной стек и показывал пустые «Сегодня» на мгновение.

## Как данные текут по системе

1. **`settingsManager.loadAppSettings()`** читает из AsyncStorage тройку
   `user_group` / `table_last_update` / `url`. Если URL пуст — подшивается
   `DEFAULT_TABLE_URL` (единственное место, где эта ссылка задана; раньше она
   дублировалась в `InputURLTablePage`).
2. **`googleSheetsParser.updateSchedulesDatabase()`**:
   `downloadScheduleFile()` → `extractGoogleSheetsInfo(url)` → `getDownloadUrl(id)`
   (`/export?format=xlsx`) → `FileSystem.downloadAsync` в `cacheDirectory + schedule.xlsx`
   → `findColumnLetterByValue(group)` → `getLessonsFromXlsx(letter)`.
   Нераспознанная ссылка и ненайденная группа **бросают ошибку**, а не завершают
   молча: иначе `lastUpdate` уже записан, а в базе лежат прежние данные.
3. **`getLessonsFromXlsx`** парсит колонку и вызывает `dbService.replaceLessons(...)` —
   очистка и вставка в ОДНОЙ транзакции. Пустой результат парсинга базу не трогает.
4. **`appStore.fetchSchedules()`** (вызывается в `useFocusEffect` каждого экрана расписания)
   тянет `getLessons` / `getLessonsWeek` → `transformDbToUiSchedule` → кладёт
   `schedulesToDay` / `scheduleNextDay` / `scheduleWeekly` в стор.

Экраны расписания **не хранят данные сами** — только выбирают селекторами из стора.
Новый экран расписания = селектор из `useAppStore` + `<ScheduleList weekData={...} needTracking={...} />`.

### Формат входной таблицы (жёстко зашит, править осторожно)

- Используется **только первый лист** книги.
- **4-я строка (index 3)** — названия групп, по ним ищется буква колонки; поиск регистронезависимый.
- Строки с **index 4 по 59** (`row` 5..60) — сами пары.
- `DAY_RANGES`: пн 5–14, вт 15–24, ср 25–34, чт 35–44, пт 45–54, сб 55–60.
- На каждую пару свои **две строки**: верхняя/нижняя неделя. `lesson_number = floor((row - startRow) / 2) + 1`.
- **Объединённая ячейка** (`!merges` по этой колонке) ⇒ `week_type = "both"`, иначе две записи: `"upper"` и `"lower"`.
- Ячейка пары парсится `parseLesson`: первая строка — предмет, остальное режется на
  преподавателей и кабинеты по regex `/(каб|\d+|зал|спортзал|бассейн|стадион|актов)/i`.
  Пустая — предмет становится `"Нету пары"`.
- Разделитель внутри ячейки — перевод строки **или** 3+ пробела.

### SQLite

Таблица одна: `lessons(id, subject NOT NULL, teacher, room, day_of_week, lesson_number, week_type)`.
`week_type` ∈ `both | upper | lower`. Выборка дня:
`WHERE day_of_week = ? AND (week_type = ? OR week_type = 'both') ORDER BY lesson_number`.

`DataBaseService` — синглтон `dbService`, все мутации идут через внутреннюю очередь
`enqueueOperation` (последовательное выполнение) и транзакции. **Не обходить очередь прямыми
вызовами `getDbInstance()`.**

## Ключевые доменные правила

- **Нумерация дней:** 1 = понедельник … 6 = суббота, **7 = воскресенье**
  (`getDayNumber` конвертирует `getDay() === 0` в 7). «Завтра» может дать 8 —
  `getLessons` мапит `"8" → "1"`. Это намеренно, не «чистить».
- **Чётность недель считается от якоря `new Date(2026, 0, 5)`** (5 января 2026) —
  `getTypeWeek()`: чётное число прошедших недель ⇒ `upper`, нечётное ⇒ `lower`.
  Смена якоря сдвигает всё расписание, менять только по явной договорённости.
- **Ручной режим типа недели** (`setTypeWeek("current" | "upper" | "lower")`) поднимает
  флаг `isChangedTypeWeek`; `Header` показывает пометку «• Изменено». `"current"` сбрасывает флаг.
- **Время пар** живёт в `convertDbToUI.LESSON_TIMES` (уроки 1–5) и `LESSON_TIME_SATURDAY`
  (`day_of_week === 6`, суббота — три пары).
  В БД время не хранится, оно подставляется при трансформации.
- Активная пара (идёт прямо сейчас) подсвечивается и получает прогресс-бар:
  `isCurrentSchedule` / `getScheduleProgress`, тик 60 с. Работает только там, где
  `needTracking={true}` — сейчас это один «Сегодня».
- `fetchSchedules` для «Недели» использует `typeWeekNextDay` — так же, как и заголовок экрана. Не разъезжается.

## Соглашения по коду

- Каждый экран — отдельный `StyleSheet.create` в конце файла, локальное имя `style`
  (в `InputURLTablePage` — `styles`). Общего хранилища стилей нет:
  `src/style/style.ts` экспортирует `COLORS` и `appTheme`.
- Обёртка любого экрана — `ScreenWrapper` (`src/components/ScreenWrapper.tsx`):
  фон `appTheme.colors.background` + `SafeAreaView` (учитывает нижний inset под
  кнопочную навигацию Android). Градиентов в проекте больше нет.
- Палитра — только через `COLORS` / `appTheme.colors` (`primary #12063a`, `secondary #141415`,
  `border/акцент #6366F1`, текст белый, приглушённый `text_muted #94A3B8`).
  Акцент в табах — тот же `#6366F1`.
- Тема — Material Design 3 (`MD3DarkTheme` с переопределёнными цветами из COLORS),
  подключается `PaperProvider` в `App.tsx`. Кнопки и поля ввода — Paper
  (`Button mode="contained"`, `TextInput mode="outlined"`); сложные кастомные
  элементы (`ScheduleList`, `LessonCard`, прогресс-бар) остаются кастомными.
- В `tabBarStyle` не задаю фиксированную высоту/паддинги — иначе ломается
  автоматический нижний safe-area inset панели табов.
- Типы выношу в `src/types/models.ts`, никаких `any` в публичных контрактах
  (`useNavigation<any>()` в экранах — допустимая сложившаяся практика, не плодить своё).
- Селекторы zustand — по одному значению на строку: `const x = useAppStore(s => s.x)`,
  а не весь стор целиком.
- Ошибки обновления таблицы **показываются пользователю через `Alert`** и дублируются
  в `console.error`; лоадер снимается в `finally`. Молчаливый `catch` здесь означал
  «обновление прошло успешно», когда оно не проходило. Текст ошибки извлекается
  через `errorMessage(error)` из `utils/utils.ts`.
- `setTimeout(..., 50)` перед `updateSchedulesDatabase()` — НЕ мусор: он даёт React
  отрисовать лоадер до заморозки JS-потока синхронным разбором XLSX. Не убирать.
- Комментарии и строки UI — по-русски.

## Ловушки и известное наследие (не «чистить» без спроса)

- **`expo-file-system` импортируется как `expo-file-system/legacy`** — в SDK 57 новый API
  другой. Прежде чем «исправлять» импорт, читаю доки v57.
- **`xlsx` тянется с CDN** (`https://cdn.sheetjs.com/xlsx-0.20.2/xlsx-0.20.2.tgz`),
  из npm-реестра его ставить нельзя. `package-lock.json` с этим разбираться умеет.
- **`expo-font` выглядит неиспользуемым, но это peer-зависимость**
  `@expo/vector-icons` (`>=14.0.4`). Удалять нельзя, даже грепом по `src` он не находится.
- `LoadingPage` рендерится и как глобальный оверлей (`isShowLoadingPage` в `App.tsx`),
  и как `children`-контейнер в `DatabaseProvider` — пропсы не ломать.
- `android/` существует на диске, но в `.gitignore`; правки там теряются при `expo prebuild`.
- UI-тексты кнопок ведут в `navigation.navigate(...)` по строковым именам — новые экраны
  регистрирую в `App.tsx` **до** того, как на них начнут навигаться.

### Что уже вычищено (не искать заново)

Переименованы: `saveAppSettigns`→`saveAppSettings`, `insertLessions`/`clearDatabase`
удалены за ненадобностью (заменил `replaceLessons`), `BottomTabParramList`→`BottomTabParamList`,
`DatabaseContex.tsx`→`DatabaseContext.tsx`, `style.tsx`→`style.ts`,
`LESSON_TIME_SUNDAY`→`LESSON_TIME_SATURDAY`. Удалены мёртвые поля стора `tommor`,
`setDateLast`, `setIsChangedTypeWeek` и пустой `globalStyles`; `dateLast` остался и
работает как детектор смены суток. Экран `Authors` подключён к стеку и кнопке в
настройках. Из `package.json` убраны `expo-blur`, `expo-status-bar` и
`expo-linear-gradient` (градиенты заменены Material Design 3 на `react-native-paper`).

## Что проверено, а что нет

- Проверено: `npx tsc --noEmit` проходит без ошибок после каждого захода правок;
  доменная логика (чётность недель, номера дней, покрытие `DAY_RANGES`,
  разбор временных строк) прогнана отдельным скриптом — результаты в истории сессии.
- **Не** проверял запуском на устройстве/эмуляторе: сборку XLSX-парсера на реальной таблице,
  поведение SQLite-очереди под нагрузкой, EAS-сборки, появление `Alert`-ов в интерфейсе.
  Любое «работает» по этим пунктам нужно подтверждать реальным прогоном.
- Ветка `main`, правки не закоммичены — коммит решает владелец проекта.
