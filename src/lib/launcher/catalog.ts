import type { ShelfApp, ShowCard } from "@/lib/launcher/types";

export const APPS: ShelfApp[] = [
  {
    id: "kino",
    title: { uk: "Кінозал", ru: "Кинозал", en: "Kinozal" },
    packageName: "ua.remontservice.kinozal",
    banner: "banner-ink",
    icon: "clapperboard",
    leanback: true,
    removable: true,
  },
  {
    id: "diag",
    title: { uk: "Діагностика", ru: "Диагностика", en: "Diagnostics" },
    packageName: "ua.remontservice.diag",
    banner: "banner-red",
    icon: "gauge",
    leanback: true,
    removable: false,
  },
  {
    id: "night",
    title: { uk: "Нічний заїзд", ru: "Ночной заезд", en: "Night Run" },
    packageName: "ua.remontservice.nightrun",
    banner: "banner-slate",
    icon: "car",
    leanback: true,
    removable: true,
  },
  {
    id: "codecs",
    title: { uk: "Кодеки", ru: "Кодеки", en: "Codecs" },
    packageName: "ua.remontservice.codecs",
    banner: "banner-violet",
    icon: "film",
    leanback: true,
    removable: true,
  },
  {
    id: "files",
    title: { uk: "Файли+", ru: "Файлы+", en: "Files+" },
    packageName: "ua.remontservice.files",
    banner: "banner-navy",
    icon: "folder",
    leanback: true,
    removable: true,
  },
  {
    id: "vision",
    title: { uk: "Огляд бокса", ru: "Обзор бокса", en: "Box View" },
    packageName: "ua.remontservice.boxview",
    banner: "banner-teal",
    icon: "scan",
    leanback: true,
    removable: true,
  },
  {
    id: "music",
    title: { uk: "Музика", ru: "Музыка", en: "Music" },
    packageName: "ua.remontservice.music",
    banner: "banner-wine",
    icon: "music",
    leanback: true,
    removable: true,
  },
  {
    id: "browser",
    title: { uk: "Браузер", ru: "Браузер", en: "Browser" },
    packageName: "ua.remontservice.browser",
    banner: "banner-ink",
    icon: "globe",
    leanback: false,
    removable: true,
  },
  {
    id: "store",
    title: { uk: "Крамниця", ru: "Магазин", en: "Store" },
    packageName: "ua.remontservice.store",
    banner: "banner-olive",
    icon: "store",
    leanback: true,
    removable: true,
  },
  {
    id: "radio",
    title: { uk: "Радіо", ru: "Радио", en: "Radio" },
    packageName: "ua.remontservice.radio",
    banner: "banner-navy",
    icon: "radio",
    leanback: false,
    removable: true,
  },
  {
    id: "gallery",
    title: { uk: "Галерея", ru: "Галерея", en: "Gallery" },
    packageName: "ua.remontservice.gallery",
    banner: "banner-slate",
    icon: "image",
    leanback: true,
    removable: true,
  },
  {
    id: "games",
    title: { uk: "Ігри", ru: "Игры", en: "Games" },
    packageName: "ua.remontservice.games",
    banner: "banner-violet",
    icon: "gamepad",
    leanback: true,
    removable: true,
  },
];

export const CONTINUE: ShowCard[] = [
  {
    id: "harbor",
    title: { uk: "Тиха гавань", ru: "Тихая гавань", en: "Quiet Harbor" },
    meta: { uk: "Серія 3 · 42 хв", ru: "Серия 3 · 42 мин", en: "Episode 3 · 42 min" },
    image: "/media/poster-harbor.jpg",
    progress: 0.62,
  },
  {
    id: "shift",
    title: { uk: "Нічна зміна", ru: "Ночная смена", en: "Night Shift" },
    meta: { uk: "Серія 1 · 18 хв", ru: "Серия 1 · 18 мин", en: "Episode 1 · 18 min" },
    image: "/media/poster-shift.jpg",
    progress: 0.28,
  },
];

export const PICKS: ShowCard[] = [
  {
    id: "wind",
    title: { uk: "Солоний вітер", ru: "Солёный ветер", en: "Salt Wind" },
    meta: { uk: "Фільм", ru: "Фильм", en: "Film" },
    image: "/media/poster-wind.jpg",
    progress: 0,
  },
  {
    id: "screen",
    title: { uk: "Теплий екран", ru: "Тёплый экран", en: "Warm Screen" },
    meta: { uk: "Короткий метр", ru: "Короткий метр", en: "Short" },
    image: "/media/poster-screen.jpg",
    progress: 0,
  },
  ...CONTINUE,
];

export const WALLPAPERS = {
  ribbons: "/media/wall-ribbons.jpg",
  port: "/media/wall-port.jpg",
  bench: "/media/wall-bench.jpg",
} as const;

export function appById(id: string) {
  return APPS.find((app) => app.id === id);
}

export function showById(id: string) {
  return [...CONTINUE, ...PICKS].find((show) => show.id === id);
}
