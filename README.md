# Tact

**Tact** — мобильное приложение расписания занятий студентов МГПК для Android.

Источник данных — публичная Google-таблица: расписание скачивается в формате
XLSX, разбирается локально и складывается в SQLite на устройстве. Собственного
сервера нет; ссылку на таблицу можно заменить своей в настройках.

## Возможности

- Версия 1.2.0: навигация по дням в диапазоне до 8 дней в обе стороны
- Расписание на неделю с выбором дня
- Поддержка верхней/нижней недели (авторасчёт и ручное переключение)
- Подсветка текущей пары с прогресс-баром
- Офлайн-режим: расписание хранится в локальной базе SQLite
- Смена группы и ссылки на таблицу в любой момент
- Тёмная тема Material Design 3 в зелёно-лаймовой палитре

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

Собираются два отдельных APK: только для 64-битных и только для 32-битных
устройств. Инструкция для пользователей и описание релиза находятся в
[`docs/releases/1.2.0.md`](docs/releases/1.2.0.md).

```bash
npx expo prebuild --platform android
cd android

./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
cp app/build/outputs/apk/release/app-release.apk ../Tact-1.2.0-arm64bit.apk

./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a
cp app/build/outputs/apk/release/app-release.apk ../Tact-1.2.0-arm32bit.apk
```

Для release-сборки нужен JDK 21 и подписанный keystore. Либо через EAS:
`eas build --platform android --profile production` (профиль production
собирает APK).

## Лицензия

[GNU GPL v3](LICENSE)
