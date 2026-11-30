# Tact

**Tact** — мобильное приложение расписания занятий студентов МГПК для Android.

Источник данных — публичная Google-таблица: расписание скачивается в формате
XLSX, разбирается локально и складывается в SQLite на устройстве. Собственного
сервера нет; ссылку на таблицу можно заменить своей в настройках.

## Возможности

- Расписание на сегодня, на завтра и на всю неделю
- Поддержка верхней/нижней недели (авторасчёт и ручное переключение)
- Подсветка текущей пары с прогресс-баром
- Офлайн-режим: расписание хранится в локальной базе SQLite
- Смена группы и ссылки на таблицу в любой момент
- Тёмная тема Material Design 3

## Стек

- Expo SDK 57 / React Native 0.86 / TypeScript (strict)
- React Navigation 7 (native-stack + bottom-tabs)
- react-native-paper (Material Design 3)
- zustand, expo-sqlite, SheetJS (xlsx), AsyncStorage

## Разработка

```bash
npm install --allow-remote=root   # xlsx ставится tarball-ом с CDN SheetJS
npm start                         # expo start
npm run android                   # expo run:android

npm test                          # юнит-тесты (jest + jest-expo)
npm run typecheck                 # проверка типов (tsc --noEmit)
```

## Сборка APK

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

Либо через EAS: `eas build --platform android --profile production` (профиль
production собирает APK).

## Лицензия

[GNU GPL v3](LICENSE)
