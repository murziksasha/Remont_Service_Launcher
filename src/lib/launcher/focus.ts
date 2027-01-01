import type { Dir, FocusPoint } from "@/lib/launcher/types";

export function moveFocus(points: FocusPoint[], current: string, dir: Dir): string {
  const cursor = points.find((point) => point.id === current) ?? points[0];
  if (!cursor) return current;
  if (dir === "left" || dir === "right") {
    const delta = dir === "left" ? -1 : 1;
    const next = points.find((point) => point.row === cursor.row && point.col === cursor.col + delta);
    return next?.id ?? cursor.id;
  }
  const delta = dir === "up" ? -1 : 1;
  let row = cursor.row + delta;
  const rows = new Set(points.map((point) => point.row));
  while (rows.has(row) || row >= 0) {
    if (!rows.has(row)) break;
    const line = points.filter((point) => point.row === row);
    if (line.length) {
      let best = line[0];
      if (!best) return cursor.id;
      let bestDist = Math.abs(best.col - cursor.col);
      for (const point of line) {
        const dist = Math.abs(point.col - cursor.col);
        if (dist < bestDist) {
          best = point;
          bestDist = dist;
        }
      }
      return best.id;
    }
    row += delta;
  }
  return cursor.id;
}

export function firstId(points: FocusPoint[]): string {
  return points[0]?.id ?? "";
}
