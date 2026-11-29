// The spot the learner tapped for one `tap-pitch` item, read back for the reveal screen (06-UI
// review fix 1): the latest stored attempt of that item in that lesson. Reads never throw; no stored
// tap is `null`, and the reveal says so in words instead of drawing a gap line.
import type { AttemptRow } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

export interface TapPoint {
  x: number;
  y: number;
}

/** The latest `tap-pitch` attempt of `itemId` in `lessonId` that carries a tap, or null. */
export function latestTap(
  rows: readonly AttemptRow[],
  lessonId: string,
  itemId: string,
): TapPoint | null {
  let best: { at: string; tap: TapPoint } | null = null;
  for (const row of rows) {
    if (row.kind !== "tap-pitch" || row.lessonId !== lessonId || row.itemId !== itemId) continue;
    if (!row.tap) continue;
    if (best === null || row.at >= best.at) best = { at: row.at, tap: row.tap };
  }
  return best ? { x: best.tap.x, y: best.tap.y } : null;
}

/** `latestTap` over the stored attempts. `store` is for tests. Never throws. */
export async function readLastTap(
  lessonId: string,
  itemId: string,
  store?: ProgressStore,
): Promise<TapPoint | null> {
  try {
    const target = store ?? (await getProgressStore());
    return latestTap(await target.attempts.toArray(), lessonId, itemId);
  } catch {
    return null;
  }
}
