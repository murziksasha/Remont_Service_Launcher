import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ClockCycle, ClockScale, ClockWeight, ClockZone, DateStyle, ExtraZone, WeekdayStyle } from "@/lib/launcher/clock";
import type { AccentId, Lang, Overscan, RowId, TileSize, WallpaperId } from "@/lib/launcher/types";

export type Settings = {
  lang: Lang;
  wallpaper: WallpaperId;
  dim: number;
  accent: AccentId;
  simpleHome: boolean;
  hiddenRows: RowId[];
  favoriteIds: string[];
  removedIds: string[];
  tileSize: TileSize;
  seenHint: boolean;
  clockCycle: ClockCycle;
  showSeconds: boolean;
  hourPad: boolean;
  dateStyle: DateStyle;
  weekday: WeekdayStyle;
  clockZone: ClockZone;
  extraZone: ExtraZone;
  showClock: boolean;
  clockScale: ClockScale;
  clockWeight: ClockWeight;
  overscan: Overscan;
  reduceMotion: boolean;
};

const defaults: Settings = {
  lang: "uk",
  wallpaper: "ribbons",
  dim: 34,
  accent: "cyan",
  simpleHome: false,
  hiddenRows: [],
  favoriteIds: ["files", "kino", "diag", "music"],
  removedIds: [],
  tileSize: "m",
  seenHint: false,
  clockCycle: "24",
  showSeconds: false,
  hourPad: true,
  dateStyle: "long",
  weekday: "long",
  clockZone: "kyiv",
  extraZone: "off",
  showClock: true,
  clockScale: "normal",
  clockWeight: "regular",
  overscan: "normal",
  reduceMotion: false,
};

type Store = Settings & {
  hydrated: boolean;
  patch: (next: Partial<Settings>) => void;
  toggleFavorite: (id: string) => void;
  moveFavorite: (id: string, dir: -1 | 1) => void;
  removeApp: (id: string) => void;
  toggleRow: (id: RowId) => void;
  reset: () => void;
};

const memoryStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

export const useHome = create<Store>()(
  persist(
    (set, get) => ({
      ...defaults,
      hydrated: false,
      patch: (next) => set(next),
      toggleFavorite: (id) => {
        const current = get().favoriteIds;
        set({
          favoriteIds: current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
        });
      },
      moveFavorite: (id, dir) => {
        const current = [...get().favoriteIds];
        const index = current.indexOf(id);
        const next = index + dir;
        if (index < 0 || next < 0 || next >= current.length) return;
        const swap = current[index];
        const other = current[next];
        if (swap === undefined || other === undefined) return;
        current[index] = other;
        current[next] = swap;
        set({ favoriteIds: current });
      },
      removeApp: (id) =>
        set({
          removedIds: [...new Set([...get().removedIds, id])],
          favoriteIds: get().favoriteIds.filter((item) => item !== id),
        }),
      toggleRow: (id) => {
        const current = get().hiddenRows;
        set({
          hiddenRows: current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
        });
      },
      reset: () => set({ ...defaults }),
    }),
    {
      name: "rs-home-v1",
      skipHydration: true,
      storage: createJSONStorage(() => (typeof window === "undefined" ? memoryStorage : localStorage)),
      partialize: (state) => ({
        lang: state.lang,
        wallpaper: state.wallpaper,
        dim: state.dim,
        accent: state.accent,
        simpleHome: state.simpleHome,
        hiddenRows: state.hiddenRows,
        favoriteIds: state.favoriteIds,
        removedIds: state.removedIds,
        tileSize: state.tileSize,
        seenHint: state.seenHint,
        clockCycle: state.clockCycle,
        showSeconds: state.showSeconds,
        hourPad: state.hourPad,
        dateStyle: state.dateStyle,
        weekday: state.weekday,
        clockZone: state.clockZone,
        extraZone: state.extraZone,
        showClock: state.showClock,
        clockScale: state.clockScale,
        clockWeight: state.clockWeight,
        overscan: state.overscan,
        reduceMotion: state.reduceMotion,
      }),
      onRehydrateStorage: () => () => {
        useHome.setState({ hydrated: true });
      },
    },
  ),
);
