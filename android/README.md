# Remont Service — Android

Откройте эту папку в Android Studio. Она подтянет Gradle 8.9 (см. `gradle/wrapper/gradle-wrapper.properties`). Сборка: Build → Build APK(s).

Пакет: `ua.remontservice.home`. Экран объявлен домашним (`CATEGORY_HOME`).

Часы, голос в поиск через Google, избранное, обои, простой дом, долгое OK, сведения, удаление, штатный лаунчер, RAM, диск, IP и тип сети реализованы в `app/src/main/java/ua/remontservice/home/`.

Установка по сети: `scripts/install-network.sh` и `scripts/install-network.ps1`. Подробности в `../docs/04-install.md`.
