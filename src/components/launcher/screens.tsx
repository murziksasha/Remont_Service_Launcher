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
  const show = (row: RowId) => simple ? row === "favorites" : !hidden.includes(row);

  return (
    <div className="flex flex-col gap-2">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-extrabold tracking-widest sm:text-2xl">REMONT SERVICE</p>
          <p className="text-sm text-muted">
            {t(lang, "brandCity")}
            <span className="mx-1.5">\u00b7</span>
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
          {t(lang, "hint")} \u00b7 {t(lang, "hideHint")}
        </FButton>
      )}
    </div>
  );
}
