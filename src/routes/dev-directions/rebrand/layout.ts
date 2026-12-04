// Pure layout maths for the direction drawings: a squarified treemap (the tracks floor plan) and a
// proportional strip (the route). No React; unit-tested.

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Placed<T> extends Rect {
  item: T;
}

function worst(row: number[], side: number): number {
  const sum = row.reduce((s, v) => s + v, 0);
  const max = Math.max(...row);
  const min = Math.min(...row);
  return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
}

/**
 * Squarified treemap (Bruls, Huizing and van Wijk 2000): rectangles with area proportional to
 * `value`, as close to square as the order allows. Items keep their given order.
 */
export function squarify<T>(items: readonly T[], value: (t: T) => number, box: Rect): Placed<T>[] {
  const total = items.reduce((s, t) => s + value(t), 0);
  if (total <= 0 || items.length === 0) return [];
  const scale = (box.w * box.h) / total;
  const queue = items.map((item) => ({ item, area: value(item) * scale }));
  const out: Placed<T>[] = [];
  let free: Rect = { ...box };
  while (queue.length > 0) {
    const side = Math.min(free.w, free.h);
    const row: typeof queue = [];
    while (queue.length > 0) {
      const next = queue[0] as (typeof queue)[number];
      const current = row.map((r) => r.area);
      if (row.length === 0 || worst([...current, next.area], side) <= worst(current, side)) {
        row.push(next);
        queue.shift();
      } else break;
    }
    const rowArea = row.reduce((s, r) => s + r.area, 0);
    if (free.w >= free.h) {
      // Lay the row as a column on the left.
      const w = rowArea / free.h;
      let y = free.y;
      for (const r of row) {
        const h = r.area / w;
        out.push({ item: r.item, x: free.x, y, w, h });
        y += h;
      }
      free = { x: free.x + w, y: free.y, w: free.w - w, h: free.h };
    } else {
      const h = rowArea / free.w;
      let x = free.x;
      for (const r of row) {
        const w = r.area / h;
        out.push({ item: r.item, x, y: free.y, w, h });
        x += w;
      }
      free = { x: free.x, y: free.y + h, w: free.w, h: free.h - h };
    }
  }
  return out;
}

/** Proportional segments along one axis with a fixed gap between them. */
export function strip<T>(
  items: readonly T[],
  value: (t: T) => number,
  length: number,
  gap: number,
): { item: T; start: number; size: number }[] {
  const total = items.reduce((s, t) => s + value(t), 0);
  const usable = Math.max(0, length - gap * Math.max(0, items.length - 1));
  let at = 0;
  return items.map((item) => {
    const size = total > 0 ? (value(item) / total) * usable : 0;
    const seg = { item, start: at, size };
    at += size + gap;
    return seg;
  });
}

/** Positions of `count` cells in a grid `cols` wide, filled row by row. */
export function cells(count: number, cols: number, size: number, gap: number) {
  return Array.from({ length: count }, (_, i) => ({
    i,
    x: (i % cols) * (size + gap),
    y: Math.floor(i / cols) * (size + gap),
  }));
}

/** The 4 x 4 Bayer threshold for an ordered dither, in [0, 1). */
export function bayer4(x: number, y: number): number {
  const m = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  return (m[(y & 3) * 4 + (x & 3)] as number) / 16;
}
