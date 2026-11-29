// The learner day (D-08, 06-RESEARCH Pattern 3b). A day is the local calendar date with a 04:00
// rollover, in the learner's time zone, so a late-night session counts for the day it started.
// Keys are YYYY-MM-DD strings. The scheduler never sees a real instant: it sees `learnerDayDate(key)`,
// noon UTC of the key, so whole-day elapsed maths equals the difference of keys and a daylight-saving
// change cannot shift a due day. Pure: the caller passes the instant (progress code reads the clock
// through `now()` in clock.ts).

/** Hours after midnight at which a new learner day starts. */
export const DAY_ROLLOVER_HOURS = 4;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The learner day of an instant: its local date, or the day before while the local clock reads
 * before 04:00. Wall-clock hours are read, not subtracted from the instant, so a daylight-saving
 * change cannot move the boundary.
 */
export function dayKey(at: Date, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? "0");
  const local = Date.UTC(part("year"), part("month") - 1, part("day"));
  const date = new Date(part("hour") < DAY_ROLLOVER_HOURS ? local - DAY_MS : local);
  return date.toISOString().slice(0, 10);
}

/** Noon UTC of a learner-day key: the only kind of date the scheduler is given. */
export function learnerDayDate(key: string): Date {
  return new Date(`${key}T12:00:00.000Z`);
}

/** The month of a learner-day key, `YYYY-MM`. */
export function monthKey(key: string): string {
  return key.slice(0, 7);
}

/** Whole days from key `a` to key `b` (negative when `b` is earlier). */
export function daysBetween(a: string, b: string): number {
  return Math.round((learnerDayDate(b).getTime() - learnerDayDate(a).getTime()) / DAY_MS);
}
