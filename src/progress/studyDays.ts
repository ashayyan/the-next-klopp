// What counts as studying today (D-34): any one unit, which is a lesson screen past the hook, one
// review answered or a low-energy session. No minimum minutes and no streak: a day is a row, and
// `units` and `minutes` only ever grow. `minutes` is stored and never shown. `lastUnit` remembers the
// latest unit for the "next action" on Home (06-12). Times come from `now()` (clock.ts, D-07).
import { now } from "./clock.ts";
import { dayKey } from "./days.ts";
import type { SettingRow, StudyDayRow } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

export type UnitKind = "lesson-screen" | "review" | "short-session";

/** Where a unit happened, for `lastUnit`. */
export interface UnitPlace {
  lessonId?: string;
  stepId?: string;
  /** Reviews answered in this unit (a review session reports its count). */
  count?: number;
}

/** A unit is capped at this many minutes, so a tab left open never inflates the day. */
export const MAX_UNIT_MINUTES = 10;

/** Whole minutes of a duration in milliseconds, rounded and capped. */
export function unitMinutes(ms: number): number {
  return Math.min(MAX_UNIT_MINUTES, Math.max(0, Math.round(ms / 60_000)));
}

/**
 * Add one unit to today's row and write `lastUnit`. `tx` is the store inside a transaction when the
 * caller has one open (recordAnswer); every write here is a Dexie write, so it joins that transaction.
 */
export async function recordStudyUnit(
  kind: UnitKind,
  ms: number,
  tx: ProgressStore,
  place: UnitPlace = {},
): Promise<void> {
  const day = dayKey(now());
  const row: StudyDayRow = (await tx.studyDays.get(day)) ?? {
    day,
    units: 0,
    minutes: 0,
    lowEnergy: false,
  };
  await tx.studyDays.put({
    day,
    units: row.units + 1,
    minutes: row.minutes + unitMinutes(ms),
    lowEnergy: row.lowEnergy || kind === "short-session",
  });
  const lastUnit: SettingRow = { key: "lastUnit", value: { kind, day, ...place } };
  await tx.settings.put(lastUnit);
}

/**
 * One unit in its own transaction, fire and forget: a failed store never reaches the learner.
 * `store` is for tests; the app uses the page store.
 */
export async function recordStudyUnitNow(
  kind: UnitKind,
  ms: number,
  place: UnitPlace = {},
  store?: ProgressStore,
): Promise<void> {
  try {
    const target = store ?? (await getProgressStore());
    await target.transaction((tx) => recordStudyUnit(kind, ms, tx, place));
  } catch {
    // The lesson goes on.
  }
}
