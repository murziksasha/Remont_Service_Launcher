export type Lang = "uk" | "ru" | "en";
export type WallpaperId = "ribbons" | "port" | "bench";
export type AccentId = "cyan" | "amber" | "mint" | "rose";
export type TileSize = "s" | "m" | "l";
export type RowId = "favorites" | "apps" | "continue" | "picks";
export type SectionId = "look" | "wall" | "clock" | "lang" | "rows" | "system" | "about";
export type Overscan = "tight" | "normal" | "wide";
export type Dir = "left" | "right" | "up" | "down";

export type Copy = Record<Lang, string>;

export type ShelfApp = {
  id: string;
  title: Copy;
  packageName: string;
  banner: string;
  icon: IconName;
  leanback: boolean;
  removable: boolean;
};

export type ShowCard = {
  id: string;
  title: Copy;
  meta: Copy;
  image: string;
  progress: number;
};

export type IconName =
  | "clapperboard"
  | "gauge"
  | "car"
  | "film"
  | "folder"
  | "scan"
  | "music"
  | "globe"
  | "store"
  | "radio"
  | "image"
  | "gamepad"
  | "star"
  | "layout"
  | "play"
  | "spark"
  | "cloud"
  | "settings"
  | "search"
  | "mic"
  | "wrench"
  | "sliders";

export type Layer =
  | { type: "home" }
  | { type: "apps" }
  | { type: "settings" }
  | { type: "search" }
  | { type: "control" }
  | { type: "service" }
  | { type: "voice" }
  | { type: "launch"; appId: string }
  | { type: "show"; showId: string }
  | { type: "info"; appId: string }
  | { type: "menu"; kind: "app" | "show"; id: string; row?: RowId }
  | { type: "slept" }
  | { type: "confirm"; action: "uninstall" | "stock" | "hide" | "reset"; id: string; row?: RowId };

export type FocusPoint = { id: string; row: number; col: number };

export const VERSION = "1.0.0-lite";

export const ACCENT_HEX: Record<AccentId, string> = {
  cyan: "#7ad7f0",
  amber: "#e2b15a",
  mint: "#8fd0a8",
  rose: "#e7a0b0",
};
