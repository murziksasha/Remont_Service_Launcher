import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { FButton } from "@/components/launcher/FButton";
import { Mark } from "@/components/launcher/icons";
import { cn } from "@/lib/cn";
import { PICKS, WALLPAPERS, appById, showById } from "@/lib/launcher/catalog";
import { formatBytes, t, tr } from "@/lib/launcher/i18n";
import { CLOCK_ZONES, formatClock, zoneLabel } from "@/lib/launcher/clock";
import type { Lang, Layer, RowId, SectionId, ShelfApp, ShowCard, TileSize } from "@/lib/launcher/types";
import { VERSION } from "@/lib/launcher/types";
import { useHome } from "@/lib/launcher/store";
import { canListen, listenOnce, type ListenFail } from "@/lib/launcher/voice";

export type Face = {
  focus: string;
  press: (id: string) => void;
  hold: (id: string) => void;
};

type Stats = {
  ramGb: number | null;
  usage: number | null;
  quota: number | null;
  net: string;
};

const SIZE: Record<TileSize, string> = { s: "tile-s", m: "", l: "tile-l" };

function AppFace({
  app,
  id,
  lang,
  favorite,
  face,
}: {
  app: ShelfApp;
  id: string;
  lang: Lang;
  favorite: boolean;
  face: Face;
}) {
  const size = useHome((state) => state.tileSize);
  return (
    <FButton id={id} focus={face.focus} onPress={face.press} onHold={face.hold} className={cn("tile flex flex-col", SIZE[size])}>
      <span className={cn("relative flex h-[62%] items-center justify-center", app.banner)}>
        <Mark name={app.icon} className="size-9" />
        {favorite ? (
          <span className="absolute top-1.5 right-1.5">
            <Mark name="star" className="size-3.5 text-accent" />
          </span>
        ) : null}
      </span>
      <span className="flex h-[38%] items-center px-2.5 text-sm font-medium">
        <span className="truncate">{tr(app.title, lang)}</span>
      </span>
    </FButton>
  );
}

function ShowFace({
  id,
  showId,
  face,
}: {
  id: string;
  showId: string;
  face: Face;
}) {
  const lang = useHome((state) => state.lang);
  const size = useHome((state) => state.tileSize);
  const show = showById(showId);
  if (!show) return null;
  return (
    <FButton
      id={id}
      focus={face.focus}
      onPress={face.press}
      onHold={face.hold}
      className={cn("tile tile-show", SIZE[size])}
    >
      <img src={show.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute inset-x-0 bottom-0 bg-night/75 px-2.5 py-1.5 text-left text-sm font-medium">
        <span className="block truncate">{tr(show.title, lang)}</span>
      </span>
      {show.progress > 0 ? (
        <span className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
          <span className="block h-full bg-accent" style={{ width: `${Math.round(show.progress * 100)}%` }} />
        </span>
      ) : null}
    </FButton>
  );
}

export function HomeScreen({
  face,
  now,
  moveId,
  stockNote,
  shelf,
  favApps,
}: {
  face: Face;
  now: Date | null;
  moveId: string | null;
  stockNote: boolean;
  shelf: ShelfApp[];
  favApps: ShelfApp[];
}) {
  const lang = useHome((state) => state.lang);
  const simple = useHome((state) => state.simpleHome);
  const hidden = useHome((state) => state.hiddenRows);
  const seenHint = useHome((state) => state.seenHint);
  const favoriteIds = useHome((state) => state.favoriteIds);
  const showClock = useHome((state) => state.showClock);
  const clockCycle = useHome((state) => state.clockCycle);
  const showSeconds = useHome((state) => state.showSeconds);
  const hourPad = useHome((state) => state.hourPad);
  const dateStyle = useHome((state) => state.dateStyle);
  const weekday = useHome((state) => state.weekday);
  const clockZone = useHome((state) => state.clockZone);
  const extraZone = useHome((state) => state.extraZone);
  const clockScale = useHome((state) => state.clockScale);
  const clockWeight = useHome((state) => state.clockWeight);
  const clock = now
    ? formatClock(now, lang, {
        cycle: clockCycle,
        seconds: showSeconds,
        pad: hourPad,
        dateStyle,
        weekday,
        zone: clockZone,
        extraZone,
      })
    : { time: "--:--", day: "", extra: null };
  const timeClass =
    clockScale === "hero"
      ? "text-5xl sm:text-7xl"
      : clockScale === "quiet"
        ? "text-2xl"
        : "text-4xl sm:text-5xl";
  const weightClass =
    clockWeight === "light" ? "font-light" : clockWeight === "black" ? "font-black" : "font-semibold";
  const pills = simple
    ? [{ id: "pill-settings", key: "settings" as const, icon: "settings" as const }]
    : [
        { id: "pill-control", key: "control" as const, icon: "sliders" as const },
        { id: "pill-apps", key: "allApps" as const, icon: "layout" as const },
        { id: "pill-settings", key: "settings" as const, icon: "settings" as const },
        { id: "pill-search", key: "search" as const, icon: "search" as const },
        { id: "pill-service", key: "service" as const, icon: "wrench" as const },
        { id: "pill-voice", key: "voice" as const, icon: "mic" as const },
      ];
  const show = (row: RowId) => (simple ? row === "favorites" : !hidden.includes(row));

  return (
    <div className="flex flex-col gap-2">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-extrabold tracking-widest sm:text-2xl">REMONT SERVICE</p>
          <p className="text-sm text-muted">
            {t(lang, "brandCity")}
            <span className="mx-1.5">·</span>
            <span className="tabular-nums">063 556 70 90</span>
          </p>
        </div>
        {showClock ? (
          <div className="text-right">
            <p className={`leading-none tabular-nums ${timeClass} ${weightClass}`}>{clock.time}</p>
            {clock.day ? <p className="mt-1 text-sm text-muted capitalize">{clock.day}</p> : null}
            {clock.extra ? (
              <p className="mt-1 text-sm text-muted tabular-nums">
                {clock.extra.label} {clock.extra.time}
              </p>
            ) : null}
          </div>
        ) : null}
      </header>

      <div className="row-scroll">
        {pills.map((pill) => (
          <FButton key={pill.id} id={pill.id} focus={face.focus} onPress={face.press} className="pill inline-flex shrink-0 items-center gap-2">
            <Mark name={pill.icon} className="size-4" />
            {t(lang, pill.key)}
          </FButton>
        ))}
      </div>

      {stockNote ? <p className="text-sm text-accent">{t(lang, "stockDone")}</p> : null}
      {moveId ? <p className="text-sm text-accent">{t(lang, "moveHint")}</p> : null}

      {show("favorites") ? (
        <Row title={t(lang, "favorites")} channel="ch-favorites" icon="star" face={face}>
          {favApps.length === 0 ? (
            <FButton id="fav-empty" focus={face.focus} onPress={face.press} className="tile tile-s">
              <span className="flex h-full items-center px-3 text-sm text-muted">{t(lang, "emptyFav")}</span>
            </FButton>
          ) : (
            favApps.map((app) => (
              <AppFace key={app.id} app={app} id={`fav-${app.id}`} lang={lang} favorite face={face} />
            ))
          )}
        </Row>
      ) : null}

      {show("apps") ? (
        <Row title={t(lang, "allApps")} channel="ch-apps" icon="layout" face={face}>
          {shelf.map((app) => (
            <AppFace
              key={app.id}
              app={app}
              id={`app-${app.id}`}
              lang={lang}
              favorite={favoriteIds.includes(app.id)}
              face={face}
            />
          ))}
        </Row>
      ) : null}

      {show("continue") ? (
        <Row title={t(lang, "continue")} channel="ch-continue" icon="play" face={face}>
          {["harbor", "shift"].map((id) => (
            <ShowFace key={id} id={`show-${id}`} showId={id} face={face} />
          ))}
        </Row>
      ) : null}

      {show("picks") ? (
        <Row title={t(lang, "picks")} channel="ch-picks" icon="spark" face={face}>
          {PICKS.map((showCard) => (
            <ShowFace key={showCard.id} id={`pick-${showCard.id}`} showId={showCard.id} face={face} />
          ))}
        </Row>
      ) : null}

      {seenHint ? null : (
        <FButton id="hint-hide" focus={face.focus} onPress={face.press} className="pill mt-1 max-w-xl text-left text-sm font-medium">
          {t(lang, "hint")} · {t(lang, "hideHint")}
        </FButton>
      )}
    </div>
  );
}

function Row({
  title,
  channel,
  icon,
  face,
  children,
}: {
  title: string;
  channel: string;
  icon: "star" | "layout" | "play" | "spark";
  face: Face;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="px-1 text-lg font-semibold">{title}</h2>
      <div className="row-scroll">
        <FButton id={channel} focus={face.focus} onPress={face.press} onHold={face.hold} className="channel">
          <Mark name={icon} className="size-5" />
        </FButton>
        {children}
      </div>
    </section>
  );
}

export function AppsScreen({ face, shelf, cols }: { face: Face; shelf: ShelfApp[]; cols: number }) {
  const lang = useHome((state) => state.lang);
  const favoriteIds = useHome((state) => state.favoriteIds);
  return (
    <Panel title={t(lang, "allApps")} backId="apps-back" face={face}>
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {shelf.map((app) => (
          <AppFace
            key={app.id}
            app={app}
            id={`grid-${app.id}`}
            lang={lang}
            favorite={favoriteIds.includes(app.id)}
            face={face}
          />
        ))}
      </div>
    </Panel>
  );
}

export function SettingsScreen({ face, section, stats }: { face: Face; section: SectionId; stats: Stats | null }) {
  const lang = useHome((state) => state.lang);
  const home = useHome();
  const sections: { id: SectionId; key: "look" | "wall" | "clock" | "lang" | "rows" | "system" | "about" }[] = [
    { id: "look", key: "look" },
    { id: "wall", key: "wall" },
    { id: "clock", key: "clock" },
    { id: "lang", key: "lang" },
    { id: "rows", key: "rows" },
    { id: "system", key: "system" },
    { id: "about", key: "about" },
  ];
  return (
    <Panel title={t(lang, "settings")} backId="set-back" face={face}>
      <div className="row-scroll">
        {sections.map((item) => (
          <FButton
            key={item.id}
            id={`sec-${item.id}`}
            focus={face.focus}
            onPress={face.press}
            className={cn("pill shrink-0", section === item.id && "text-accent")}
          >
            {t(lang, item.key)}
          </FButton>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-3">
        {section === "look" ? (
          <>
            <p className="text-sm text-muted">{t(lang, "accent")}</p>
            <div className="flex flex-wrap gap-2">
              {(["cyan", "amber", "mint", "rose"] as const).map((accent) => (
                <FButton key={accent} id={`accent-${accent}`} focus={face.focus} onPress={face.press} className={cn("pill", home.accent === accent && "text-accent")}>
                  {t(lang, accent)}
                </FButton>
              ))}
            </div>
            <p className="text-sm text-muted">{t(lang, "tileSize")}</p>
            <div className="flex flex-wrap gap-2">
              {(["s", "m", "l"] as const).map((size) => (
                <FButton key={size} id={`size-${size}`} focus={face.focus} onPress={face.press} className={cn("pill", home.tileSize === size && "text-accent")}>
                  {t(lang, size === "s" ? "small" : size === "m" ? "medium" : "large")}
                </FButton>
              ))}
            </div>
            <FButton id="simple-toggle" focus={face.focus} onPress={face.press} className="pill max-w-md text-left">
              {t(lang, "simple")}: {home.simpleHome ? t(lang, "on") : t(lang, "turnedOff")}
              <span className="mt-1 block text-sm font-normal text-muted">{t(lang, "simpleHelp")}</span>
            </FButton>
            <p className="text-sm text-muted">{t(lang, "overscan")}</p>
            <p className="max-w-xl text-sm text-muted">{t(lang, "overscanHelp")}</p>
            <div className="flex flex-wrap gap-2">
              {(["tight", "normal", "wide"] as const).map((edge) => (
                <FButton key={edge} id={`scan-${edge}`} focus={face.focus} onPress={face.press} className={cn("pill", home.overscan === edge && "text-accent")}>
                  {t(lang, edge)}
                </FButton>
              ))}
            </div>
            <FButton id="motion-toggle" focus={face.focus} onPress={face.press} className="pill max-w-md text-left">
              {t(lang, "motion")}: {home.reduceMotion ? t(lang, "motionLess") : t(lang, "motionFull")}
              <span className="mt-1 block text-sm font-normal text-muted">{t(lang, "motionHelp")}</span>
            </FButton>
          </>
        ) : null}
        {section === "wall" ? (
          <>
            <div className="flex flex-wrap gap-2">
              {(["ribbons", "port", "bench"] as const).map((wall) => (
                <FButton key={wall} id={`wall-${wall}`} focus={face.focus} onPress={face.press} className={cn("tile tile-s overflow-hidden", home.wallpaper === wall && "text-accent")}>
                  <img src={WALLPAPERS[wall]} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-night/75 px-2 py-1 text-sm">{t(lang, wall)}</span>
                </FButton>
              ))}
            </div>
            <FButton id="dim" focus={face.focus} onPress={face.press} className="pill max-w-md text-left">
              {t(lang, "dim")}: {home.dim}%
              <span className="mt-1 block text-sm font-normal text-muted">
                {lang === "ru"
                  ? "Влево — светлее, вправо — темнее."
                  : lang === "en"
                    ? "Left is brighter, right is darker."
                    : "Ліворуч — світліше, праворуч — темніше."}
              </span>
            </FButton>
          </>
        ) : null}
        {section === "clock" ? (
          <>
            <p className="text-sm font-semibold text-accent">{t(lang, "radical")}</p>
            <p className="max-w-xl text-sm text-muted">{t(lang, "radicalHelp")}</p>
            <p className="text-sm text-muted">{t(lang, "scale")}</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["quiet", "scaleQuiet"],
                  ["normal", "scaleNormal"],
                  ["hero", "scaleHero"],
                ] as const
              ).map(([id, key]) => (
                <FButton key={id} id={`scale-${id}`} focus={face.focus} onPress={face.press} className={cn("pill", home.clockScale === id && "text-accent")}>
                  {t(lang, key)}
                </FButton>
              ))}
            </div>
            <p className="text-sm text-muted">{t(lang, "weight")}</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["light", "weightLight"],
                  ["regular", "weightRegular"],
                  ["black", "weightBlack"],
                ] as const
              ).map(([id, key]) => (
                <FButton key={id} id={`weight-${id}`} focus={face.focus} onPress={face.press} className={cn("pill", home.clockWeight === id && "text-accent")}>
                  {t(lang, key)}
                </FButton>
              ))}
            </div>
            <FButton id="show-clock" focus={face.focus} onPress={face.press} className="pill max-w-md text-left">
              {t(lang, "showClock")}: {home.showClock ? t(lang, "on") : t(lang, "turnedOff")}
            </FButton>
            <p className="text-sm text-muted">{t(lang, "extraZone")}</p>
            <div className="flex flex-wrap gap-2">
              <FButton id="extra-off" focus={face.focus} onPress={face.press} className={cn("pill", home.extraZone === "off" && "text-accent")}>
                {t(lang, "extraOff")}
              </FButton>
              {CLOCK_ZONES.map((zone) => (
                <FButton key={zone.id} id={`extra-${zone.id}`} focus={face.focus} onPress={face.press} className={cn("pill", home.extraZone === zone.id && "text-accent")}>
                  {zoneLabel(lang, zone.id)}
                </FButton>
              ))}
            </div>
            <p className="mt-2 text-sm font-semibold text-accent">{t(lang, "fine")}</p>
            <p className="max-w-xl text-sm text-muted">{t(lang, "fineHelp")}</p>
            <div className="flex flex-wrap gap-2">
              <FButton id="clock-24" focus={face.focus} onPress={face.press} className={cn("pill", home.clockCycle === "24" && "text-accent")}>
                {t(lang, "h24")}
              </FButton>
              <FButton id="clock-12" focus={face.focus} onPress={face.press} className={cn("pill", home.clockCycle === "12" && "text-accent")}>
                {t(lang, "h12")}
              </FButton>
            </div>
            <div className="flex flex-wrap gap-2">
              <FButton id="seconds-toggle" focus={face.focus} onPress={face.press} className="pill text-left">
                {t(lang, "seconds")}: {home.showSeconds ? t(lang, "on") : t(lang, "turnedOff")}
              </FButton>
              <FButton id="pad-toggle" focus={face.focus} onPress={face.press} className="pill text-left">
                {t(lang, "pad")}: {home.hourPad ? t(lang, "on") : t(lang, "turnedOff")}
              </FButton>
            </div>
            <p className="text-sm text-muted">{t(lang, "weekday")}</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["off", "weekdayOff"],
                  ["short", "weekdayShort"],
                  ["long", "weekdayLong"],
                ] as const
              ).map(([id, key]) => (
                <FButton key={id} id={`weekday-${id}`} focus={face.focus} onPress={face.press} className={cn("pill", home.weekday === id && "text-accent")}>
                  {t(lang, key)}
                </FButton>
              ))}
            </div>
            <p className="text-sm text-muted">{t(lang, "dateStyle")}</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["off", "dateOff"],
                  ["long", "dateLong"],
                  ["short", "dateShort"],
                  ["num", "dateNum"],
                  ["iso", "dateIso"],
                ] as const
              ).map(([id, key]) => (
                <FButton key={id} id={`date-${id}`} focus={face.focus} onPress={face.press} className={cn("pill", home.dateStyle === id && "text-accent")}>
                  {t(lang, key)}
                </FButton>
              ))}
            </div>
            <p className="text-sm text-muted">{t(lang, "zone")}</p>
            <div className="flex flex-wrap gap-2">
              {CLOCK_ZONES.map((zone) => (
                <FButton key={zone.id} id={`zone-${zone.id}`} focus={face.focus} onPress={face.press} className={cn("pill", home.clockZone === zone.id && "text-accent")}>
                  {zoneLabel(lang, zone.id)}
                </FButton>
              ))}
            </div>
          </>
        ) : null}
        {section === "lang" ? (
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["uk", "Українська"],
                ["ru", "Русский"],
                ["en", "English"],
              ] as const
            ).map(([id, label]) => (
              <FButton key={id} id={`lang-${id}`} focus={face.focus} onPress={face.press} className={cn("pill", home.lang === id && "text-accent")}>
                {label}
              </FButton>
            ))}
          </div>
        ) : null}
        {section === "rows"
          ? (["favorites", "apps", "continue", "picks"] as const).map((row) => (
              <FButton key={row} id={`row-${row}`} focus={face.focus} onPress={face.press} className="pill max-w-md text-left">
                {t(lang, row === "apps" ? "allApps" : row === "continue" ? "continue" : row === "picks" ? "picks" : "favorites")}
                {": "}
                {home.hiddenRows.includes(row) ? t(lang, "showRow") : t(lang, "hideRow")}
              </FButton>
            ))
          : null}
        {section === "system" ? (
          <>
            <StatsBlock lang={lang} stats={stats} />
            <FButton id="go-stock" focus={face.focus} onPress={face.press} className="pill max-w-md text-left">
              {t(lang, "stock")}
            </FButton>
            <FButton id="go-install" focus={face.focus} onPress={face.press} className="pill max-w-md text-left">
              {t(lang, "install")}
            </FButton>
          </>
        ) : null}
        {section === "about" ? (
          <>
            <p className="max-w-xl text-sm leading-relaxed text-muted">{t(lang, "aboutBody")}</p>
            <p className="text-sm">
              {t(lang, "version")}: {VERSION}
            </p>
            <FButton id="do-reset" focus={face.focus} onPress={face.press} className="pill max-w-md text-left">
              {t(lang, "reset")}
            </FButton>
          </>
        ) : null}
      </div>
    </Panel>
  );
}

function StatsBlock({ lang, stats }: { lang: Lang; stats: Stats | null }) {
  const ram = stats?.ramGb != null ? `${stats.ramGb} GB` : t(lang, "unknown");
  return (
    <div className="max-w-xl text-sm leading-relaxed">
      <p>
        {t(lang, "memory")}: {ram}
      </p>
      <p>
        {t(lang, "storage")}: {formatBytes(stats?.usage ?? null, lang)} / {formatBytes(stats?.quota ?? null, lang)}
      </p>
      <p>
        {t(lang, "network")}: {stats?.net || t(lang, "unknown")}
      </p>
      <p className="mt-2 text-muted">{t(lang, "statsNote")}</p>
      <p className="text-muted">{t(lang, "ipNote")}</p>
    </div>
  );
}

export function searchHits(shelf: ShelfApp[], lang: Lang, query: string) {
  const needle = query.trim().toLowerCase();
  const apps = shelf.filter((app) => {
    const title = tr(app.title, lang).toLowerCase();
    return !needle || title.includes(needle) || app.packageName.includes(needle);
  });
  const shows: ShowCard[] = [];
  const seen = new Set<string>();
  for (const show of PICKS) {
    if (seen.has(show.id)) continue;
    seen.add(show.id);
    const title = tr(show.title, lang).toLowerCase();
    if (!needle || title.includes(needle)) shows.push(show);
  }
  return { apps, shows };
}

export function SearchScreen({
  face,
  query,
  setQuery,
  shelf,
}: {
  face: Face;
  query: string;
  setQuery: (value: string) => void;
  shelf: ShelfApp[];
}) {
  const lang = useHome((state) => state.lang);
  const hits = searchHits(shelf, lang, query);
  return (
    <Panel title={t(lang, "search")} backId="search-back" face={face}>
      <input
        id="search-field"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t(lang, "searchField")}
        className={cn("pill mb-4 w-full max-w-xl placeholder:text-muted", face.focus === "search-field" && "tv-focus")}
      />
      {hits.apps.length + hits.shows.length === 0 ? <p className="text-muted">{t(lang, "searchEmpty")}</p> : null}
      <div className="row-scroll">
        {hits.apps.map((app) => (
          <AppFace key={app.id} app={app} id={`found-app-${app.id}`} lang={lang} favorite={false} face={face} />
        ))}
        {hits.shows.map((show) => (
          <ShowFace key={show.id} id={`found-show-${show.id}`} showId={show.id} face={face} />
        ))}
      </div>
    </Panel>
  );
}

export function ControlScreen({
  face,
  volume,
  sleepMin,
  left,
  stats,
}: {
  face: Face;
  volume: number;
  sleepMin: number;
  left: number;
  stats: Stats | null;
}) {
  const lang = useHome((state) => state.lang);
  const remain = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <Panel title={t(lang, "control")} backId="ctrl-back" face={face}>
      <p className="text-sm text-muted">
        {t(lang, "network")}: {stats?.net || t(lang, "unknown")}
      </p>
      <p className="mt-3 text-sm text-muted">{t(lang, "volume")}</p>
      <div className="mt-2 flex gap-2">
        <FButton id="vol-down" focus={face.focus} onPress={face.press} className="pill">
          −
        </FButton>
        <span className="pill">{volume}</span>
        <FButton id="vol-up" focus={face.focus} onPress={face.press} className="pill">
          +
        </FButton>
      </div>
      <p className="mt-4 text-sm text-muted">
        {t(lang, "sleep")} {sleepMin ? `· ${remain}` : ""}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {[
          [0, "off"],
          [30, "min30"],
          [60, "min60"],
          [90, "min90"],
        ].map(([min, key]) => (
          <FButton
            key={key}
            id={`sleep-${min}`}
            focus={face.focus}
            onPress={face.press}
            className={cn("pill", sleepMin === min && "text-accent")}
          >
            {t(lang, key as "off")}
          </FButton>
        ))}
      </div>
      <FButton id="ctrl-stock" focus={face.focus} onPress={face.press} className="pill mt-4 max-w-md text-left">
        {t(lang, "stock")}
      </FButton>
    </Panel>
  );
}

export function ServiceScreen({ face }: { face: Face }) {
  const lang = useHome((state) => state.lang);
  const lines = [t(lang, "coffee"), t(lang, "consoles"), t(lang, "pads"), t(lang, "electronics")];
  return (
    <Panel title="Remont Service" backId="svc-back" face={face}>
      <p className="text-sm text-muted">{t(lang, "serviceLead")}</p>
      <ul className="mt-3 flex flex-col gap-2 text-lg">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="mt-4 text-3xl font-semibold tabular-nums">063 556 70 90</p>
      <FButton id="svc-call" focus={face.focus} onPress={face.press} className="pill mt-4">
        {t(lang, "call")}
      </FButton>
    </Panel>
  );
}

export function VoiceScreen({
  face,
  listenRef,
  onHeard,
  onPartial,
}: {
  face: Face;
  listenRef: MutableRefObject<() => void>;
  onHeard: (text: string) => void;
  onPartial: (text: string) => void;
}) {
  const lang = useHome((state) => state.lang);
  const [phase, setPhase] = useState<"idle" | "listen" | ListenFail>(() => (canListen() ? "idle" : "none"));
  const stopRef = useRef<(() => void) | null>(null);
  const heardRef = useRef(onHeard);
  const partialRef = useRef(onPartial);
  heardRef.current = onHeard;
  partialRef.current = onPartial;
  useEffect(() => {
    listenRef.current = () => {
      stopRef.current?.();
      setPhase("listen");
      stopRef.current = listenOnce(
        lang,
        (text) => {
          setPhase("idle");
          heardRef.current(text);
        },
        (reason) => {
          setPhase(reason);
          if (reason === "none" || reason === "blocked") document.getElementById("voice-field")?.focus();
        },
        (text) => partialRef.current(text),
      );
    };
    return () => {
      stopRef.current?.();
      listenRef.current = () => undefined;
    };
  }, [lang, listenRef]);
  const note =
    phase === "listen"
      ? t(lang, "voiceListening")
      : phase === "none"
        ? t(lang, "voiceNone")
        : phase === "blocked"
          ? t(lang, "voiceBlocked")
          : phase === "miss"
            ? t(lang, "voiceMiss")
            : t(lang, "voiceBody");
  return (
    <Panel title={t(lang, "voice")} backId="voice-back" face={face}>
      <h3 className="text-2xl font-semibold">{t(lang, "voiceTitle")}</h3>
      <p className="mt-2 max-w-xl text-muted">{note}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <FButton id="voice-listen" focus={face.focus} onPress={face.press} className="pill">
          {t(lang, "voiceListen")}
        </FButton>
        <FButton id="voice-go" focus={face.focus} onPress={face.press} className="pill">
          {t(lang, "voiceGo")}
        </FButton>
        <FButton id="voice-search" focus={face.focus} onPress={face.press} className="pill">
          {t(lang, "toSearch")}
        </FButton>
      </div>
    </Panel>
  );
}

export function MenuScreen({ face, layer }: { face: Face; layer: Extract<Layer, { type: "menu" }> }) {
  const lang = useHome((state) => state.lang);
  const favoriteIds = useHome((state) => state.favoriteIds);
  const app = layer.kind === "app" ? appById(layer.id) : undefined;
  const show = layer.kind === "show" ? showById(layer.id) : undefined;
  const title = app ? tr(app.title, lang) : show ? tr(show.title, lang) : "";
  const acts: { id: string; label: string }[] = [];
  acts.push({ id: "act-open", label: t(lang, "open") });
  if (layer.kind === "app") {
    acts.push({
      id: "act-fav",
      label: favoriteIds.includes(layer.id) ? t(lang, "removeFav") : t(lang, "addFav"),
    });
    if (favoriteIds.includes(layer.id)) acts.push({ id: "act-move", label: t(lang, "move") });
    acts.push({ id: "act-info", label: t(lang, "aboutApp") });
    if (app?.removable) acts.push({ id: "act-uninstall", label: t(lang, "uninstall") });
  }
  if (layer.row) acts.push({ id: "act-hide", label: t(lang, "hideRow") });
  return (
    <div className="menu-card mx-auto w-full max-w-md p-4">
      <p className="text-sm text-muted">{t(lang, "actions")}</p>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className="mt-3 flex flex-col gap-2">
        {acts.map((act) => (
          <FButton key={act.id} id={act.id} focus={face.focus} onPress={face.press} className="pill text-left">
            {act.label}
          </FButton>
        ))}
      </div>
    </div>
  );
}

export function menuActIds(layer: Extract<Layer, { type: "menu" }>, favoriteIds: string[]) {
  const app = layer.kind === "app" ? appById(layer.id) : undefined;
  const ids = ["act-open"];
  if (layer.kind === "app") {
    ids.push("act-fav");
    if (favoriteIds.includes(layer.id)) ids.push("act-move");
    ids.push("act-info");
    if (app?.removable) ids.push("act-uninstall");
  }
  if (layer.row) ids.push("act-hide");
  return ids;
}

export function ConfirmScreen({ face, layer }: { face: Face; layer: Extract<Layer, { type: "confirm" }> }) {
  const lang = useHome((state) => state.lang);
  const text =
    layer.action === "uninstall"
      ? t(lang, "uninstallAsk")
      : layer.action === "stock"
        ? t(lang, "stockAsk")
        : layer.action === "hide"
          ? t(lang, "hideAsk")
          : lang === "ru"
            ? "Сбросить полки, обои и язык к начальным?"
            : lang === "en"
              ? "Reset shelves, wallpaper and language to the start?"
              : "Скинути полиці, шпалери й мову до початкових?";
  return (
    <div className="menu-card mx-auto w-full max-w-lg p-5">
      <p className="text-lg leading-relaxed">{text}</p>
      <div className="mt-4 flex gap-2">
        <FButton id="confirm-no" focus={face.focus} onPress={face.press} className="pill">
          {t(lang, "cancel")}
        </FButton>
        <FButton id="confirm-yes" focus={face.focus} onPress={face.press} className="pill text-accent">
          {t(lang, "confirm")}
        </FButton>
      </div>
    </div>
  );
}

export function InfoScreen({ face, appId }: { face: Face; appId: string }) {
  const lang = useHome((state) => state.lang);
  const app = appById(appId);
  if (!app) return null;
  return (
    <Panel title={tr(app.title, lang)} backId="info-back" face={face}>
      <p className="text-sm text-muted">{t(lang, "package")}</p>
      <p className="font-medium">{app.packageName}</p>
      <p className="mt-3">{app.leanback ? t(lang, "kindTv") : t(lang, "kindMobile")}</p>
      <p>{app.removable ? t(lang, "removable") : t(lang, "systemApp")}</p>
      <FButton id="info-open" focus={face.focus} onPress={face.press} className="pill mt-4">
        {t(lang, "open")}
      </FButton>
    </Panel>
  );
}

export function LaunchScreen({ face, appId }: { face: Face; appId: string }) {
  const lang = useHome((state) => state.lang);
  const app = appById(appId);
  if (!app) return null;
  return (
    <Panel title={tr(app.title, lang)} backId="launch-back" face={face}>
      <div className={cn("tile flex flex-col", app.banner)}>
        <span className="flex h-[62%] items-center justify-center">
          <Mark name={app.icon} className="size-10" />
        </span>
      </div>
      <p className="mt-4 max-w-xl text-muted">{t(lang, "launchNote")}</p>
      <p className="mt-2 text-sm text-muted">{app.packageName}</p>
    </Panel>
  );
}

export function ShowScreen({ face, showId }: { face: Face; showId: string }) {
  const lang = useHome((state) => state.lang);
  const show = showById(showId);
  if (!show) return null;
  return (
    <Panel title={tr(show.title, lang)} backId="show-back" face={face}>
      <img src={show.image} alt="" className="h-64 w-full max-w-md rounded-tile object-cover" />
      <p className="mt-3 text-muted">{tr(show.meta, lang)}</p>
      <p className="mt-2 max-w-xl text-muted">{t(lang, "showNote")}</p>
    </Panel>
  );
}

export function SleptScreen({ face }: { face: Face }) {
  const lang = useHome((state) => state.lang);
  return (
    <div className="menu-card mx-auto max-w-lg p-6 text-center">
      <p className="text-lg">{t(lang, "sleepDone")}</p>
      <FButton id="wake" focus={face.focus} onPress={face.press} className="pill mt-4">
        OK
      </FButton>
    </div>
  );
}

function Panel({
  title,
  backId,
  face,
  children,
}: {
  title: string;
  backId: string;
  face: Face;
  children: ReactNode;
}) {
  const lang = useHome((state) => state.lang);
  return (
    <div className="panel p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-3">
        <FButton id={backId} focus={face.focus} onPress={face.press} className="pill">
          {t(lang, "back")}
        </FButton>
        <h2 className="text-2xl font-semibold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

export function RemoteDock({
  lang,
  onDir,
  onOk,
  onBack,
  onMenu,
}: {
  lang: Lang;
  onDir: (dir: "left" | "right" | "up" | "down") => void;
  onOk: () => void;
  onBack: () => void;
  onMenu: () => void;
}) {
  return (
    <div className="remote-dock">
      <div className="grid grid-cols-3 gap-1.5">
        <span />
        <Pad label="up" onClick={() => onDir("up")}>
          <ChevronUp className="size-5" />
        </Pad>
        <span />
        <Pad label="left" onClick={() => onDir("left")}>
          <ChevronLeft className="size-5" />
        </Pad>
        <HoldOk label={t(lang, "ok")} onOk={onOk} onMenu={onMenu} />
        <Pad label="right" onClick={() => onDir("right")}>
          <ChevronRight className="size-5" />
        </Pad>
        <span />
        <Pad label="down" onClick={() => onDir("down")}>
          <ChevronDown className="size-5" />
        </Pad>
        <span />
      </div>
      <div className="flex flex-col justify-center gap-1.5">
        <button type="button" className="pill" onClick={onBack}>
          {t(lang, "back")}
        </button>
        <button type="button" className="pill" onClick={onMenu}>
          {t(lang, "menu")}
        </button>
      </div>
    </div>
  );
}

function Pad({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} className="grid h-11 w-11 place-items-center rounded-full bg-pill" onClick={onClick}>
      {children}
    </button>
  );
}

function HoldOk({ label, onOk, onMenu }: { label: string; onOk: () => void; onMenu: () => void }) {
  return (
    <button
      type="button"
      className="grid h-11 w-11 place-items-center rounded-full bg-pill font-semibold"
      onClick={onOk}
      onContextMenu={(event) => {
        event.preventDefault();
        onMenu();
      }}
    >
      {label}
    </button>
  );
}
