# Архитектура

## Веб-превью

Стек страницы: React, TanStack Router, состояние полок в `zustand` + `localStorage` (ключ `rs-home-v1`).

| Файл | Роль |
| --- | --- |
| `src/lib/launcher/catalog.ts` | демонстрационные пакеты и кадры |
| `src/lib/launcher/store.ts` | язык, обои, акцент, избранное, скрытые ряды |
| `src/lib/launcher/points.ts` | сетка фокуса |
| `src/lib/launcher/focus.ts` | стрелки: по колонке в ряду, к ближайшей колонке между рядами |
| `src/components/launcher/Launcher.tsx` | стек окон и клавиатура |
| `src/components/launcher/screens.tsx` | дом, настройки, меню |
| `src/lib/launcher/clock.ts` | час, дата, пояса |
| `src/lib/launcher/voice.ts` | микрофон браузера в строку поиска |

Фокус виртуальный: класс `tv-focus`, не системный tab. Так стрелки не спорят с прокруткой страницы. Исключение — поле поиска.

Часы считаются на устройстве. Сети для времени нет. Пояса — IANA: Киев по умолчанию, плюс устройство, UTC, Лондон, Варшава, Берлин, Нью-Йорк, Дубай и Токио. Второй пояс можно закрепить рядом.

## Android

Каталог `android/`. Пакет `ua.remontservice.home`. minSdk 26, targetSdk 35.

- Kotlin, Jetpack Compose, `androidx.tv:tv-material` для карточки с фокусом пульта и долгим OK.
- Списки — обычный Compose `LazyRow` / `LazyVerticalGrid`. Свежая документация Android TV прямо просит их вместо устаревших `TvLazyRow` из `tv-foundation`. Зависимость `tv-foundation` 1.0.0 всё равно подключена.
- Настройки — DataStore Preferences (`remont_home`).
- Часы — `java.time` и те же пояса, что в веб-превью. С секундами тик раз в секунду, без них — раз в 30 секунд.
- Голос — сначала `RecognizerIntent` (любое системное окно, не только Google). Если его нет, `SpeechRecognizer`: офлайн на API 31+ и каждая служба `RecognitionService`. Цепочка языков и повтор офлайн, если нет сети. `RECORD_AUDIO` только для прямого движка. В веб-превью на телефоне строка открывает клавиатуру, потому что встроенного Web Speech в WebView часто нет.
- Картинки обоев — Coil для файла с приставки, три пресета в `res/drawable-nodpi`.
- Слои: `ui` (`HomeApp`), `data` (`SettingsStore`, `Clock`, `Device`). Отдельный domain-модуль для Lite не заводился: модели лежат рядом с данными.

`AndroidManifest` объявляет `CATEGORY_HOME`, `LEANBACK_LAUNCHER` и обычный `LAUNCHER`, чтобы лаунчер можно было открыть до выбора «всегда». `QUERY_ALL_PACKAGES` нужен, чтобы видеть все пакеты на Android 11+.

Память — `ActivityManager.MemoryInfo`. Диск — `StatFs` по data. IP — первый не-loopback IPv4. Тип сети — `NetworkCapabilities` Wi-Fi или Ethernet.

Штатный дом: ищется другая activity с `CATEGORY_HOME`, не наш пакет, и запускается. Свой пакет не стирается.

Удаление — `ACTION_DELETE`. Сведения — `ACTION_APPLICATION_DETAILS_SETTINGS`. Свои обои — `OpenDocument` и persistable permission.

## Чего нет общего хранилища

Веб и Android не синхронизируются. Это два лица одного продукта: превью для просмотра и лаунчер для приставки.
