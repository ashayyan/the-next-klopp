// What counts as studying today (D-34): any one unit, which is a lesson screen past the hook, one
// review answered, a low-energy session, a Watch Gym clip or a chapter wrap-up. No minimum minutes and no streak: a day is a row, and
// `units` and `minutes` only ever grow. `minutes` is stored and never shown. `lastUnit` remembers the
// latest unit for the "next action" on Home (06-12). Times come from `now()` (clock.ts, D-07).
import { now } from "./clock.ts";
import { dayKey, monthKey } from "./days.ts";
import type { SettingRow, StudyDayRow } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

/**
 * `watch-gym` is one finished Watch Gym clip and `chapter-end` one finished chapter wrap-up (08-05,
 * D-23). Both count the day like any unit and write no card.
 */
export type UnitKind =
  | "lesson-screen"
  | "review"
  | "short-session"
  | "placement"
  | "watch-gym"
  | "chapter-end";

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
  return Math.min(MAX_UNIT_MINUTES, wholeMs(ms / 60_000));
}

/** A whole number of at least 0; NaN or Infinity read as 0, so a bad timer never makes a row the importer refuses (WR-A03). */
export function wholeMs(ms: number): number {
  return Number.isFinite(ms) ? Math.max(0, Math.round(ms)) : 0;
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

// ---- counting days (PROG-03, D-33) --------------------------------------------------------------
// Two figures and nothing else: the days learned in this month and the days learned in total. A day is
// a row with at least one unit. There is no run of days, no gap and no comparison with another month,
// so a month that begins again at 0 is a fresh start and not a loss.

/** Days with at least one unit in the learner month of `todayKey` (`YYYY-MM-DD`). */
export function daysThisMonth(rows: readonly StudyDayRow[], todayKey: string): number {
  const month = monthKey(todayKey);
  return rows.filter((row) => row.units > 0 && monthKey(row.day) === month).length;
}

/** Days with at least one unit, all time. */
export function daysTotal(rows: readonly StudyDayRow[]): number {
  return rows.filter((row) => row.units > 0).length;
}

export interface StudyDayCounts {
  thisMonth: number;
  total: number;
}

/** The two figures of a list of rows as of the learner day `todayKey`. */
export function countStudyDays(rows: readonly StudyDayRow[], todayKey: string): StudyDayCounts {
  return { thisMonth: daysThisMonth(rows, todayKey), total: daysTotal(rows) };
}

/** The two figures read from the store as of now; zeros when the store cannot be read. Never throws. */
export async function readStudyDayCounts(store?: ProgressStore): Promise<StudyDayCounts> {
  try {
    const target = store ?? (await getProgressStore());
    return countStudyDays(await target.studyDays.toArray(), dayKey(now()));
  } catch {
    return { thisMonth: 0, total: 0 };
  }
}
