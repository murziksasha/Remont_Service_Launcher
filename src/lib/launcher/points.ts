import type { ClockZone } from "@/lib/launcher/clock";
import { CLOCK_ZONES } from "@/lib/launcher/clock";
import type { FocusPoint, RowId, SectionId } from "@/lib/launcher/types";

export function homePoints(input: {
  simple: boolean;
  hidden: RowId[];
  favIds: string[];
  appIds: string[];
  continueIds: string[];
  pickIds: string[];
  seenHint: boolean;
}): FocusPoint[] {
  const points: FocusPoint[] = [];
  const pills = input.simple
    ? ["pill-settings"]
    : ["pill-control", "pill-apps", "pill-settings", "pill-search", "pill-service", "pill-voice"];
  pills.forEach((id, col) => points.push({ id, row: 0, col }));

  let row = 1;
  const hidden = (id: RowId) => !input.simple && input.hidden.includes(id);
  const showFav = input.simple || !input.hidden.includes("favorites");
  if (showFav) {
    points.push({ id: "ch-favorites", row, col: 0 });
    const ids = input.favIds.length ? input.favIds.map((id) => `fav-${id}`) : ["fav-empty"];
    ids.forEach((id, index) => points.push({ id, row, col: index + 1 }));
    row += 1;
  }

  const push = (key: RowId, channel: string, ids: string[]) => {
    if (input.simple || hidden(key)) return;
    points.push({ id: channel, row, col: 0 });
    ids.forEach((id, index) => points.push({ id, row, col: index + 1 }));
    row += 1;
  };
  push("apps", "ch-apps", input.appIds.map((id) => `app-${id}`));
  push("continue", "ch-continue", input.continueIds.map((id) => `show-${id}`));
  push("picks", "ch-picks", input.pickIds.map((id) => `pick-${id}`));
  if (!input.seenHint) points.push({ id: "hint-hide", row, col: 0 });
  return points;
}

const SECTIONS: SectionId[] = ["look", "wall", "clock", "lang", "rows", "system", "about"];

const ZONES: ClockZone[] = CLOCK_ZONES.map((zone) => zone.id);

export function settingsPoints(section: SectionId): FocusPoint[] {
  const points: FocusPoint[] = [{ id: "set-back", row: 0, col: 0 }];
  SECTIONS.forEach((id, index) => points.push({ id: `sec-${id}`, row: 1, col: index }));
  if (section === "look") {
    ["accent-cyan", "accent-amber", "accent-mint", "accent-rose"].forEach((id, index) =>
      points.push({ id, row: 2, col: index }),
    );
    ["size-s", "size-m", "size-l"].forEach((id, index) => points.push({ id, row: 3, col: index }));
    points.push({ id: "simple-toggle", row: 4, col: 0 });
    ["scan-tight", "scan-normal", "scan-wide"].forEach((id, index) => points.push({ id, row: 5, col: index }));
    points.push({ id: "motion-toggle", row: 6, col: 0 });
  } else if (section === "wall") {
    ["wall-ribbons", "wall-port", "wall-bench"].forEach((id, index) => points.push({ id, row: 2, col: index }));
    points.push({ id: "dim", row: 3, col: 0 });
  } else if (section === "clock") {
    ["scale-quiet", "scale-normal", "scale-hero"].forEach((id, index) => points.push({ id, row: 2, col: index }));
    ["weight-light", "weight-regular", "weight-black"].forEach((id, index) => points.push({ id, row: 3, col: index }));
    points.push({ id: "show-clock", row: 4, col: 0 });
    points.push({ id: "extra-off", row: 5, col: 0 });
    ZONES.forEach((id, index) => points.push({ id: `extra-${id}`, row: 5, col: index + 1 }));
    points.push({ id: "clock-24", row: 6, col: 0 });
    points.push({ id: "clock-12", row: 6, col: 1 });
    points.push({ id: "seconds-toggle", row: 7, col: 0 });
    points.push({ id: "pad-toggle", row: 7, col: 1 });
    ["weekday-off", "weekday-short", "weekday-long"].forEach((id, index) => points.push({ id, row: 8, col: index }));
    ["date-off", "date-long", "date-short", "date-num", "date-iso"].forEach((id, index) =>
      points.push({ id, row: 9, col: index }),
    );
    ZONES.forEach((id, index) => points.push({ id: `zone-${id}`, row: 10, col: index }));
  } else if (section === "lang") {
    ["lang-uk", "lang-ru", "lang-en"].forEach((id, index) => points.push({ id, row: 2, col: index }));
  } else if (section === "rows") {
    ["row-favorites", "row-apps", "row-continue", "row-picks"].forEach((id, index) =>
      points.push({ id, row: 2 + index, col: 0 }),
    );
  } else if (section === "system") {
    points.push({ id: "go-stock", row: 2, col: 0 });
    points.push({ id: "go-install", row: 3, col: 0 });
  } else {
    points.push({ id: "do-reset", row: 2, col: 0 });
  }
  return points;
}

export function columnPoints(prefix: string, ids: string[], columns: number, backId: string): FocusPoint[] {
  const points: FocusPoint[] = [{ id: backId, row: 0, col: 0 }];
  ids.forEach((id, index) => {
    points.push({
      id: `${prefix}${id}`,
      row: 1 + Math.floor(index / columns),
      col: index % columns,
    });
  });
  return points;
}
