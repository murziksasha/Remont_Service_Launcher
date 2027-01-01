import type { Lang } from "@/lib/launcher/types";
import { t, type CopyKey } from "@/lib/launcher/i18n";

export type ClockZone = "device" | "kyiv" | "utc" | "london" | "warsaw" | "berlin" | "newyork" | "dubai" | "tokyo";
export type ExtraZone = "off" | ClockZone;
export type DateStyle = "off" | "long" | "short" | "num" | "iso";
export type WeekdayStyle = "off" | "short" | "long";
export type ClockScale = "quiet" | "normal" | "hero";
export type ClockWeight = "light" | "regular" | "black";
export type ClockCycle = "24" | "12";

export type ClockPrefs = {
  cycle: ClockCycle;
  seconds: boolean;
  pad: boolean;
  weekday: WeekdayStyle;
  dateStyle: DateStyle;
  zone: ClockZone;
  extraZone: ExtraZone;
};

type ZoneRow = { id: ClockZone; tz?: string; key: CopyKey };

export const CLOCK_ZONES: ZoneRow[] = [
  { id: "device", key: "zoneDevice" },
  { id: "kyiv", tz: "Europe/Kyiv", key: "zoneKyiv" },
  { id: "utc", tz: "UTC", key: "zoneUtc" },
  { id: "london", tz: "Europe/London", key: "zoneLondon" },
  { id: "warsaw", tz: "Europe/Warsaw", key: "zoneWarsaw" },
  { id: "berlin", tz: "Europe/Berlin", key: "zoneBerlin" },
  { id: "newyork", tz: "America/New_York", key: "zoneNewYork" },
  { id: "dubai", tz: "Asia/Dubai", key: "zoneDubai" },
  { id: "tokyo", tz: "Asia/Tokyo", key: "zoneTokyo" },
];

const LOCALES: Record<Lang, string> = { uk: "uk-UA", ru: "ru-RU", en: "en-GB" };

function zoneName(id: ClockZone): string | undefined {
  return CLOCK_ZONES.find((zone) => zone.id === id)?.tz;
}

function parts(date: Date, timeZone: string | undefined) {
  const list = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) => list.find((part) => part.type === type)?.value ?? "";
  return {
    hour: Number(pick("hour")),
    minute: pick("minute"),
    second: pick("second"),
    year: pick("year"),
    month: pick("month"),
    day: pick("day"),
  };
}

export function formatTime(date: Date, lang: Lang, prefs: ClockPrefs, zone: ClockZone): string {
  const piece = parts(date, zoneName(zone));
  let hour = piece.hour;
  let suffix = "";
  if (prefs.cycle === "12") {
    suffix = hour >= 12 ? (lang === "en" ? " PM" : " пп") : lang === "en" ? " AM" : " дп";
    hour = hour % 12 || 12;
  }
  const hours = prefs.pad ? String(hour).padStart(2, "0") : String(hour);
  const body = prefs.seconds ? `${hours}:${piece.minute}:${piece.second}` : `${hours}:${piece.minute}`;
  return body + suffix;
}

function formatDay(date: Date, lang: Lang, prefs: ClockPrefs, zone: ClockZone): string {
  const timeZone = zoneName(zone);
  const locale = LOCALES[lang];
  const bits: string[] = [];
  if (prefs.weekday !== "off") {
    bits.push(new Intl.DateTimeFormat(locale, { weekday: prefs.weekday, timeZone }).format(date));
  }
  const piece = parts(date, timeZone);
  if (prefs.dateStyle === "iso") bits.push(`${piece.year}-${piece.month}-${piece.day}`);
  else if (prefs.dateStyle === "num") {
    bits.push(lang === "en" ? `${piece.month}/${piece.day}/${piece.year}` : `${piece.day}.${piece.month}.${piece.year}`);
  } else if (prefs.dateStyle === "short" || prefs.dateStyle === "long") {
    bits.push(
      new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: prefs.dateStyle === "long" ? "long" : "short",
        timeZone,
      }).format(date),
    );
  }
  return bits.join(", ");
}

export function formatClock(date: Date, lang: Lang, prefs: ClockPrefs) {
  const extra =
    prefs.extraZone !== "off" && prefs.extraZone !== prefs.zone
      ? {
          label: t(lang, CLOCK_ZONES.find((zone) => zone.id === prefs.extraZone)?.key ?? "zoneUtc"),
          time: formatTime(date, lang, prefs, prefs.extraZone),
        }
      : null;
  return {
    time: formatTime(date, lang, prefs, prefs.zone),
    day: formatDay(date, lang, prefs, prefs.zone),
    extra,
  };
}

export function zoneLabel(lang: Lang, id: ClockZone): string {
  const row = CLOCK_ZONES.find((zone) => zone.id === id);
  return row ? t(lang, row.key) : id;
}
