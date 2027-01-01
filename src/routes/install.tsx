import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { t } from "@/lib/launcher/i18n";
import { useHome } from "@/lib/launcher/store";
import { VERSION } from "@/lib/launcher/types";

export const Route = createFileRoute("/install")({
  component: InstallPage,
});

const COPY = {
  uk: {
    apk: [
      "Зберіть файл remont-service-home.apk з теки android у Android Studio: Build → Build APK.",
      "Скопіюйте APK на флешку або покладіть його в завантаження приставки.",
      "Відкрийте файл на боксі й дозвольте встановлення з цього джерела.",
      "Коли Android спитає домашній екран, оберіть Remont Service і «Завжди».",
    ],
    net: [
      "Телефон або комп’ютер і приставка мають бути в одній Wi-Fi.",
      "На боксі сім разів натисніть номер збірки й увімкніть налагодження мережею (ADB по мережі).",
      "Дізнайтесь IP приставки в її налаштуваннях мережі.",
      "На комп’ютері: adb connect IP:5555, потім adb install -r remont-service-home.apk.",
      "Підтвердьте запит налагодження на екрані телевізора.",
    ],
    backHome: "Повернути штатний екран можна в Налаштування → Система → Штатний лаунчер.",
    branches: "Гілка dev — щоденна робота. main — стабільна полиця. prod — збірка, яку ставите на приставки.",
  },
  ru: {
    apk: [
      "Соберите файл remont-service-home.apk из папки android в Android Studio: Build → Build APK.",
      "Скопируйте APK на флешку или в загрузки приставки.",
      "Откройте файл на боксе и разрешите установку из этого источника.",
      "Когда Android спросит домашний экран, выберите Remont Service и «Всегда».",
    ],
    net: [
      "Телефон или компьютер и приставка должны быть в одной Wi-Fi.",
      "На боксе семь раз нажмите номер сборки и включите отладку по сети (ADB).",
      "Узнайте IP приставки в её сетевых настройках.",
      "На компьютере: adb connect IP:5555, затем adb install -r remont-service-home.apk.",
      "Подтвердите запрос отладки на экране телевизора.",
    ],
    backHome: "Вернуть штатный экран можно в Настройки → Система → Штатный лаунчер.",
    branches: "Ветка dev — ежедневная работа. main — стабильная полка. prod — сборка, которую ставите на приставки.",
  },
  en: {
    apk: [
      "Build remont-service-home.apk from the android folder in Android Studio: Build → Build APK.",
      "Copy the APK to a USB stick or the box downloads folder.",
      "Open the file on the box and allow installs from that source.",
      "When Android asks for a home screen, pick Remont Service and Always.",
    ],
    net: [
      "The computer and the box must share one Wi-Fi.",
      "On the box, tap the build number seven times and turn on network debugging (ADB).",
      "Read the box IP in its network settings.",
      "On the computer: adb connect IP:5555, then adb install -r remont-service-home.apk.",
      "Confirm the debugging prompt on the TV.",
    ],
    backHome: "The stock screen is still there: Settings → System → Stock launcher.",
    branches: "dev is daily work. main is the stable shelf. prod is the build you put on boxes.",
  },
} as const;

function InstallPage() {
  const lang = useHome((state) => state.lang);
  const patch = useHome((state) => state.patch);
  const text = COPY[lang];

  useEffect(() => {
    void useHome.persist.rehydrate();
  }, []);

  return (
    <main className="min-h-dvh bg-night px-5 py-8 text-ink">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <p className="text-sm font-semibold tracking-widest text-accent">REMONT SERVICE · {VERSION}</p>
        <h1 className="text-3xl font-semibold">{t(lang, "installTitle")}</h1>
        <p className="text-muted">{t(lang, "installLead")}</p>
        <div className="flex gap-2">
          {(
            [
              ["uk", "Українська"],
              ["ru", "Русский"],
              ["en", "English"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className="pill" onClick={() => patch({ lang: id })}>
              {label}
            </button>
          ))}
        </div>
        <section className="panel p-5">
          <h2 className="text-xl font-semibold">{t(lang, "apkTitle")}</h2>
          <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed">
            {text.apk.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <section className="panel p-5">
          <h2 className="text-xl font-semibold">{t(lang, "netTitle")}</h2>
          <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed">
            {text.net.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <pre className="mt-4 overflow-x-auto rounded-tile bg-black/40 p-3 text-sm text-accent">
            {`adb connect 192.168.0.10:5555\nadb install -r remont-service-home.apk`}
          </pre>
        </section>
        <p className="text-sm text-muted">{text.backHome}</p>
        <p className="text-sm text-muted">{text.branches}</p>
        <Link to="/" className="pill w-fit">
          {t(lang, "homeLink")}
        </Link>
      </div>
    </main>
  );
}
