import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  AppsScreen,
  ConfirmScreen,
  ControlScreen,
  HomeScreen,
  InfoScreen,
  LaunchScreen,
  MenuScreen,
  RemoteDock,
  SearchScreen,
  ServiceScreen,
  SettingsScreen,
  ShowScreen,
  SleptScreen,
  VoiceScreen,
  menuActIds,
  searchHits,
  type Face,
} from "@/components/launcher/screens";
import { APPS, WALLPAPERS } from "@/lib/launcher/catalog";
import { moveFocus } from "@/lib/launcher/focus";
import { t } from "@/lib/launcher/i18n";
import { columnPoints, homePoints, settingsPoints } from "@/lib/launcher/points";
import { useHome } from "@/lib/launcher/store";
import { ACCENT_HEX, type AccentId, type Dir, type FocusPoint, type Layer, type RowId, type SectionId, type TileSize } from "@/lib/launcher/types";
import { CLOCK_ZONES, type ClockScale, type ClockWeight, type ClockZone, type DateStyle, type ExtraZone, type WeekdayStyle } from "@/lib/launcher/clock";

type Stats = {
  ramGb: number | null;
  usage: number | null;
  quota: number | null;
  net: string;
};

const ROWS: RowId[] = ["favorites", "apps", "continue", "picks"];
const SECTIONS: SectionId[] = ["look", "wall", "clock", "lang", "rows", "system", "about"];

function isRow(value: string): value is RowId {
  return ROWS.includes(value as RowId);
}

function isSection(value: string): value is SectionId {
  return SECTIONS.includes(value as SectionId);
}

function parseTile(id: string): { kind: "app" | "show"; raw: string; row?: RowId } | null {
  if (id.startsWith("fav-") && id !== "fav-empty") return { kind: "app", raw: id.slice(4), row: "favorites" };
  if (id.startsWith("app-")) return { kind: "app", raw: id.slice(4), row: "apps" };
  if (id.startsWith("grid-")) return { kind: "app", raw: id.slice(5) };
  if (id.startsWith("show-")) return { kind: "show", raw: id.slice(5), row: "continue" };
  if (id.startsWith("pick-")) return { kind: "show", raw: id.slice(5), row: "picks" };
  if (id.startsWith("found-app-")) return { kind: "app", raw: id.slice(10) };
  if (id.startsWith("found-show-")) return { kind: "show", raw: id.slice(11) };
  return null;
}

function keyDir(key: string): Dir | null {
  if (key === "ArrowLeft") return "left";
  if (key === "ArrowRight") return "right";
  if (key === "ArrowUp") return "up";
  if (key === "ArrowDown") return "down";
  return null;
}

export function Launcher() {
  const navigate = useNavigate();
  const lang = useHome((state) => state.lang);
  const simple = useHome((state) => state.simpleHome);
  const hidden = useHome((state) => state.hiddenRows);
  const favoriteIds = useHome((state) => state.favoriteIds);
  const removedIds = useHome((state) => state.removedIds);
  const seenHint = useHome((state) => state.seenHint);
  const dim = useHome((state) => state.dim);
  const wallpaper = useHome((state) => state.wallpaper);
  const accent = useHome((state) => state.accent);
  const showClock = useHome((state) => state.showClock);
  const showSeconds = useHome((state) => state.showSeconds);
  const hourPad = useHome((state) => state.hourPad);
  const reduceMotion = useHome((state) => state.reduceMotion);
  const overscan = useHome((state) => state.overscan);
  const patch = useHome((state) => state.patch);
  const toggleFavorite = useHome((state) => state.toggleFavorite);
  const moveFavorite = useHome((state) => state.moveFavorite);
  const removeApp = useHome((state) => state.removeApp);
  const toggleRow = useHome((state) => state.toggleRow);
  const reset = useHome((state) => state.reset);

  const [stack, setStack] = useState<Layer[]>([{ type: "home" }]);
  const [focus, setFocus] = useState("fav-files");
  const [section, setSection] = useState<SectionId>("look");
  const [query, setQuery] = useState("");
  const [voiceDraft, setVoiceDraft] = useState("");
  const [moveId, setMoveId] = useState<string | null>(null);
  const [stockNote, setStockNote] = useState(false);
  const [volume, setVolume] = useState(18);
  const [sleepMin, setSleepMin] = useState(0);
  const [left, setLeft] = useState(0);
  const [slept, setSlept] = useState(false);
  const [cols, setCols] = useState(4);
  const [now, setNow] = useState<Date | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const endsAt = useRef<number | null>(null);
  const voiceListen = useRef<() => void>(() => undefined);

  const layer = stack[stack.length - 1] ?? { type: "home" as const };
  const shelf = useMemo(
    () => APPS.filter((app) => !removedIds.includes(app.id)),
    [removedIds],
  );
  const favApps = useMemo(
    () =>
      favoriteIds
        .map((id) => shelf.find((app) => app.id === id))
        .filter((app): app is (typeof shelf)[number] => Boolean(app)),
    [favoriteIds, shelf],
  );
  const hits = useMemo(() => searchHits(shelf, lang, query), [shelf, lang, query]);

  const points = useMemo<FocusPoint[]>(() => {
    if (layer.type === "home") {
      return homePoints({
        simple,
        hidden,
        favIds: favApps.map((app) => app.id),
        appIds: shelf.map((app) => app.id),
        continueIds: ["harbor", "shift"],
        pickIds: ["wind", "screen", "harbor", "shift"],
        seenHint,
      });
    }
    if (layer.type === "apps") return columnPoints("grid-", shelf.map((app) => app.id), cols, "apps-back");
    if (layer.type === "settings") return settingsPoints(section);
    if (layer.type === "search") {
      const list: FocusPoint[] = [
        { id: "search-back", row: 0, col: 0 },
        { id: "search-field", row: 0, col: 1 },
      ];
      hits.apps.forEach((app, index) => list.push({ id: `found-app-${app.id}`, row: 1, col: index }));
      hits.shows.forEach((show, index) =>
        list.push({ id: `found-show-${show.id}`, row: 1, col: hits.apps.length + index }),
      );
      return list;
    }
    if (layer.type === "control") {
      return [
        { id: "ctrl-back", row: 0, col: 0 },
        { id: "vol-down", row: 1, col: 0 },
        { id: "vol-up", row: 1, col: 1 },
        { id: "sleep-0", row: 2, col: 0 },
        { id: "sleep-30", row: 2, col: 1 },
        { id: "sleep-60", row: 2, col: 2 },
        { id: "sleep-90", row: 2, col: 3 },
        { id: "ctrl-stock", row: 3, col: 0 },
      ];
    }
    if (layer.type === "service") {
      return [
        { id: "svc-back", row: 0, col: 0 },
        { id: "svc-call", row: 1, col: 0 },
      ];
    }
    if (layer.type === "voice") {
      return [
        { id: "voice-back", row: 0, col: 0 },
        { id: "voice-field", row: 1, col: 0 },
        { id: "voice-listen", row: 2, col: 0 },
        { id: "voice-go", row: 2, col: 1 },
        { id: "voice-search", row: 3, col: 0 },
      ];
    }
    if (layer.type === "menu") {
      return menuActIds(layer, favoriteIds).map((id, index) => ({ id, row: index, col: 0 }));
    }
    if (layer.type === "confirm") {
      return [
        { id: "confirm-no", row: 0, col: 0 },
        { id: "confirm-yes", row: 0, col: 1 },
      ];
    }
    if (layer.type === "info") {
      return [
        { id: "info-back", row: 0, col: 0 },
        { id: "info-open", row: 1, col: 0 },
      ];
    }
    if (layer.type === "launch") return [{ id: "launch-back", row: 0, col: 0 }];
    if (layer.type === "show") return [{ id: "show-back", row: 0, col: 0 }];
    return [{ id: "wake", row: 0, col: 0 }];
  }, [layer, simple, hidden, favApps, shelf, seenHint, cols, section, hits, favoriteIds]);

  const focusRef = useRef(focus);
  const pointsRef = useRef(points);
  focusRef.current = focus;
  pointsRef.current = points;

  function push(next: Layer) {
    setStack((current) => [...current, next]);
  }
  function pop() {
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
  }
  function home() {
    setMoveId(null);
    setStack([{ type: "home" }]);
  }
  function replaceTop(next: Layer) {
    setStack((current) => [...current.slice(0, -1), next]);
  }

  function onDir(dir: Dir) {
    if (moveId && (dir === "left" || dir === "right")) {
      moveFavorite(moveId, dir === "left" ? -1 : 1);
      return;
    }
    if (focusRef.current === "dim" && (dir === "left" || dir === "right")) {
      const next = Math.min(80, Math.max(0, dim + (dir === "right" ? 5 : -5)));
      patch({ dim: next });
      return;
    }
    setFocus(moveFocus(pointsRef.current, focusRef.current, dir));
  }

  function back() {
    const active = document.activeElement;
    if (active instanceof HTMLInputElement) {
      active.blur();
      setFocus("search-field");
      return;
    }
    if (moveId) {
      setMoveId(null);
      return;
    }
    if (layer.type !== "home") pop();
  }

  function hold(id: string) {
    if (id.startsWith("ch-") && isRow(id.slice(3))) {
      push({ type: "confirm", action: "hide", id: id.slice(3), row: id.slice(3) as RowId });
      return;
    }
    const tile = parseTile(id);
    if (!tile) return;
    setMoveId(null);
    push({ type: "menu", kind: tile.kind, id: tile.raw, row: tile.row });
  }

  function chooseSleep(min: number) {
    setSleepMin(min);
    setSlept(false);
    if (min === 0) {
      endsAt.current = null;
      setLeft(0);
      return;
    }
    endsAt.current = Date.now() + min * 60_000;
    setLeft(min * 60);
  }

  function press(id: string) {
    if (moveId) {
      setMoveId(null);
      return;
    }
    setFocus(id);
    if (id === "search-field") {
      document.getElementById("search-field")?.focus();
      return;
    }
    if (
      id.endsWith("-back") ||
      id === "set-back" ||
      id === "confirm-no"
    ) {
      pop();
      return;
    }
    if (id === "wake") {
      chooseSleep(0);
      home();
      return;
    }
    if (id === "pill-control") return push({ type: "control" });
    if (id === "pill-apps" || id === "fav-empty") return push({ type: "apps" });
    if (id === "pill-settings") return push({ type: "settings" });
    if (id === "pill-search") return push({ type: "search" });
    if (id === "pill-service") return push({ type: "service" });
    if (id === "pill-voice") {
      const field = document.getElementById("voice-field");
      if (field instanceof HTMLInputElement) field.focus();
      push({ type: "voice" });
      setFocus("voice-field");
      return;
    }
    if (id === "hint-hide") return patch({ seenHint: true });
    if (id.startsWith("ch-") && isRow(id.slice(3))) {
      return push({ type: "confirm", action: "hide", id: id.slice(3), row: id.slice(3) as RowId });
    }
    if (id.startsWith("sec-") && isSection(id.slice(4))) return setSection(id.slice(4) as SectionId);
    if (id.startsWith("accent-")) return patch({ accent: id.slice(7) as AccentId });
    if (id.startsWith("size-")) return patch({ tileSize: id.slice(5) as TileSize });
    if (id === "simple-toggle") return patch({ simpleHome: !simple });
    if (id === "show-clock") return patch({ showClock: !showClock });
    if (id === "seconds-toggle") return patch({ showSeconds: !showSeconds });
    if (id === "pad-toggle") return patch({ hourPad: !hourPad });
    if (id === "motion-toggle") return patch({ reduceMotion: !reduceMotion });
    if (id === "clock-24" || id === "clock-12") return patch({ clockCycle: id === "clock-12" ? "12" : "24" });
    if (id.startsWith("date-")) {
      const style = id.slice(5);
      if (style === "off" || style === "long" || style === "short" || style === "num" || style === "iso") {
        return patch({ dateStyle: style as DateStyle });
      }
    }
    if (id.startsWith("weekday-")) {
      const value = id.slice(8);
      if (value === "off" || value === "short" || value === "long") return patch({ weekday: value as WeekdayStyle });
    }
    if (id.startsWith("scale-")) {
      const value = id.slice(6);
      if (value === "quiet" || value === "normal" || value === "hero") return patch({ clockScale: value as ClockScale });
    }
    if (id.startsWith("weight-")) {
      const value = id.slice(7);
      if (value === "light" || value === "regular" || value === "black") return patch({ clockWeight: value as ClockWeight });
    }
    if (id.startsWith("zone-")) {
      const value = id.slice(5);
      if (CLOCK_ZONES.some((zone) => zone.id === value)) return patch({ clockZone: value as ClockZone });
    }
    if (id.startsWith("extra-")) {
      const value = id.slice(6);
      if (value === "off") return patch({ extraZone: "off" });
      if (CLOCK_ZONES.some((zone) => zone.id === value)) return patch({ extraZone: value as ExtraZone });
    }
    if (id === "scan-tight" || id === "scan-normal" || id === "scan-wide") {
      return patch({ overscan: id.slice(5) as "tight" | "normal" | "wide" });
    }
    if (id.startsWith("wall-")) return patch({ wallpaper: id.slice(5) as typeof wallpaper });
    if (id.startsWith("lang-")) return patch({ lang: id.slice(5) as typeof lang });
    if (id.startsWith("row-") && isRow(id.slice(4))) return toggleRow(id.slice(4) as RowId);
    if (id === "go-stock" || id === "ctrl-stock") return push({ type: "confirm", action: "stock", id: "stock" });
    if (id === "go-install") return void navigate({ to: "/install" });
    if (id === "do-reset") return push({ type: "confirm", action: "reset", id: "reset" });
    if (id === "vol-down") return setVolume((value) => Math.max(0, value - 1));
    if (id === "vol-up") return setVolume((value) => Math.min(40, value + 1));
    if (id.startsWith("sleep-")) return chooseSleep(Number(id.slice(6)));
    if (id === "svc-call") {
      window.location.href = "tel:+380635567090";
      return;
    }
    if (id === "voice-field") {
      const field = document.getElementById("voice-field");
      if (field instanceof HTMLInputElement) field.focus();
      return;
    }
    if (id === "voice-listen") {
      voiceListen.current();
      return;
    }
    if (id === "voice-go") {
      const value = voiceDraft.trim();
      if (!value) return;
      setQuery(value);
      setStack([{ type: "home" }, { type: "search" }]);
      setFocus("search-field");
      return;
    }
    if (id === "voice-search") {
      setStack([{ type: "home" }, { type: "search" }]);
      return;
    }
    if (id === "confirm-yes" && layer.type === "confirm") {
      if (layer.action === "uninstall") removeApp(layer.id);
      if (layer.action === "stock") setStockNote(true);
      if (layer.action === "hide" && layer.row) toggleRow(layer.row);
      if (layer.action === "reset") reset();
      home();
      return;
    }
    if (layer.type === "menu") {
      if (id === "act-open" && layer.kind === "app") return replaceTop({ type: "launch", appId: layer.id });
      if (id === "act-open") return replaceTop({ type: "show", showId: layer.id });
      if (id === "act-fav") {
        toggleFavorite(layer.id);
        pop();
        return;
      }
      if (id === "act-move") {
        setMoveId(layer.id);
        pop();
        setFocus(`fav-${layer.id}`);
        return;
      }
      if (id === "act-info") return replaceTop({ type: "info", appId: layer.id });
      if (id === "act-uninstall") return push({ type: "confirm", action: "uninstall", id: layer.id });
      if (id === "act-hide" && layer.row) return push({ type: "confirm", action: "hide", id: layer.row, row: layer.row });
    }
    if (id === "info-open" && layer.type === "info") return replaceTop({ type: "launch", appId: layer.appId });
    const tile = parseTile(id);
    if (tile?.kind === "app") push({ type: "launch", appId: tile.raw });
    if (tile?.kind === "show") push({ type: "show", showId: tile.raw });
  }

  const api = useRef({ press, hold, back, onDir, home, focus });
  api.current = { press, hold, back, onDir, home, focus };

  useEffect(() => {
    void useHome.persist.rehydrate();
  }, []);

  useEffect(() => {
    if (!points.some((point) => point.id === focus)) setFocus(points[0]?.id ?? "pill-settings");
  }, [points, focus]);

  useEffect(() => {
    document.getElementById(focus)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [focus]);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let live = true;
    void (async () => {
      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { effectiveType?: string; type?: string };
      };
      let usage: number | null = null;
      let quota: number | null = null;
      try {
        const estimate = await navigator.storage?.estimate?.();
        usage = estimate?.usage ?? null;
        quota = estimate?.quota ?? null;
      } catch {
        usage = null;
      }
      if (!live) return;
      setStats({
        ramGb: nav.deviceMemory ?? null,
        usage,
        quota,
        net: nav.connection?.type || nav.connection?.effectiveType || "",
      });
    })();
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const apply = () => setCols(window.innerWidth < 720 ? 2 : 4);
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (endsAt.current == null) return;
      const remain = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setLeft(remain);
      if (remain === 0) {
        endsAt.current = null;
        setSlept(true);
        setStack((current) => (current.some((item) => item.type === "slept") ? current : [...current, { type: "slept" }]));
      }
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let timer: number | null = null;
    let held = false;
    const down = (event: KeyboardEvent) => {
      const typing = document.activeElement instanceof HTMLInputElement;
      if (typing && event.key !== "Escape") return;
      if (event.key === "Escape" || (event.key === "Backspace" && !typing)) {
        event.preventDefault();
        api.current.back();
        return;
      }
      const dir = keyDir(event.key);
      if (dir) {
        event.preventDefault();
        api.current.onDir(dir);
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (event.repeat) return;
        held = false;
        timer = window.setTimeout(() => {
          held = true;
          api.current.hold(api.current.focus);
        }, 520);
        return;
      }
      if (event.key === "ContextMenu" || event.key === "F2") {
        event.preventDefault();
        api.current.hold(api.current.focus);
      }
      if (event.key === "Home") {
        event.preventDefault();
        api.current.home();
      }
    };
    const up = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      if (document.activeElement instanceof HTMLInputElement) return;
      if (timer != null) window.clearTimeout(timer);
      timer = null;
      if (!held) api.current.press(api.current.focus);
      held = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      if (timer != null) window.clearTimeout(timer);
    };
  }, []);

  const face: Face = { focus, press, hold };
  const accentStyle = { "--color-accent": ACCENT_HEX[accent] } as CSSProperties;
  const pad =
    overscan === "wide" ? "px-8 pt-8 sm:px-16 sm:pt-12" : overscan === "tight" ? "px-2 pt-2 sm:px-3 sm:pt-3" : "px-4 pt-4 sm:px-7 sm:pt-6";

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden text-ink" data-motion={reduceMotion ? "less" : "full"} style={accentStyle}>
      <div className="relative mx-auto flex min-h-0 w-full max-w-[1440px] flex-1 flex-col">
        <img className="wallpaper" src={WALLPAPERS[wallpaper]} alt="" />
        <div className="absolute inset-0" style={{ background: `rgb(5 8 14 / ${dim}%)` }} />
        <div className={`relative z-10 min-h-0 flex-1 overflow-y-auto pb-6 lg:pb-28 ${pad}`}>
          <input
            id="voice-field"
            enterKeyHint="search"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            value={voiceDraft}
            placeholder={t(lang, "searchField")}
            onChange={(event) => setVoiceDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              const value = event.currentTarget.value.trim();
              if (!value) return;
              setQuery(value);
              setStack([{ type: "home" }, { type: "search" }]);
              setFocus("search-field");
            }}
            className={
              layer.type === "voice"
                ? `pill mb-3 w-full max-w-xl text-lg ${focus === "voice-field" ? "tv-focus" : ""}`
                : "pointer-events-none fixed top-0 left-0 -z-10 h-px w-px opacity-0"
            }
          />
          {layer.type === "home" ? (
            <HomeScreen face={face} now={now} moveId={moveId} stockNote={stockNote} shelf={shelf} favApps={favApps} />
          ) : null}
          {layer.type === "apps" ? <AppsScreen face={face} shelf={shelf} cols={cols} /> : null}
          {layer.type === "settings" ? <SettingsScreen face={face} section={section} stats={stats} /> : null}
          {layer.type === "search" ? (
            <SearchScreen face={face} query={query} setQuery={setQuery} shelf={shelf} />
          ) : null}
          {layer.type === "control" ? (
            <ControlScreen face={face} volume={volume} sleepMin={sleepMin} left={left} stats={stats} />
          ) : null}
          {layer.type === "service" ? <ServiceScreen face={face} /> : null}
          {layer.type === "voice" ? (
            <VoiceScreen
              face={face}
              listenRef={voiceListen}
              onPartial={setVoiceDraft}
              onHeard={(text) => {
                setVoiceDraft(text);
                setQuery(text);
                setStack([{ type: "home" }, { type: "search" }]);
                setFocus("search-field");
              }}
            />
          ) : null}
          {layer.type === "menu" ? <MenuScreen face={face} layer={layer} /> : null}
          {layer.type === "confirm" ? <ConfirmScreen face={face} layer={layer} /> : null}
          {layer.type === "info" ? <InfoScreen face={face} appId={layer.appId} /> : null}
          {layer.type === "launch" ? <LaunchScreen face={face} appId={layer.appId} /> : null}
          {layer.type === "show" ? <ShowScreen face={face} showId={layer.showId} /> : null}
          {layer.type === "slept" ? <SleptScreen face={face} /> : null}
        </div>
      </div>
      <RemoteDock lang={lang} onDir={onDir} onOk={() => press(focus)} onBack={back} onMenu={() => hold(focus)} />
    </div>
  );
}
