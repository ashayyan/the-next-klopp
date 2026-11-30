// What a short session offers (PROG-04, D-36). One content type per session, in this order: up to 6
// review cards that are due, lowest retrievability first; else one Watch Gym clip (08-31, WG-03: the
// next unplayed clip, else the one played longest ago) when the build has any; else the next lesson
// when its spec says `effort: "low"` and it takes 5 minutes or less; else up to 4 early reviews of
// learned cards. With none of the four there is nothing to offer and home hides the button. Never a
// new hard lesson.
//
// Pure and free of the schema, the store and the scheduler, so home reads it without growing the
// shell (06-16): home passes every item with `r: 0` because it only needs to know whether anything
// qualifies, and the `/session` page passes the real retrievability.

/** Most due review cards in one short session. */
export const MAX_DUE = 6;
/** Most early reviews in one short session. */
export const MAX_EARLY = 4;
/** Longest lesson a short session may offer, in minutes. */
export const MAX_LESSON_MIN = 5;

/** A card id with its chance of recall today (0 to 1); lower comes first. */
export interface Scored {
  id: string;
  r: number;
}

/** The part of the next lesson a short session reads. */
export interface SessionLesson {
  id: string;
  effort: "low" | "normal";
  durationMin: number;
}

export type SessionKind = "due" | "clip" | "lesson" | "early";

export type SessionContent =
  | { kind: "due"; ids: string[] }
  | { kind: "clip"; missionId: string }
  | { kind: "lesson"; lessonId: string }
  | { kind: "early"; ids: string[] };

export interface SessionInput {
  /** Cards due today or earlier, in this build. */
  due: readonly Scored[];
  /**
   * The Watch Gym clip a short session would play (08-31): the next unplayed mission in curriculum
   * order, else the one played longest ago (select.ts nextClip). Absent or null when the build has no
   * mission, so the picker falls through to the Phase 6 order.
   */
  nextClip?: string | null;
  /** The lesson a "Start:" button would open next, or null. */
  nextLesson: SessionLesson | null;
  /** Cards already learned and not yet due, in this build. */
  learned: readonly Scored[];
}

/** The ids of at most `max` items, lowest retrievability first, ties by id. */
function lowestFirst(items: readonly Scored[], max: number): string[] {
  return [...items]
    .filter((item) => Number.isFinite(item.r))
    .sort((a, b) => a.r - b.r || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, max)
    .map((item) => item.id);
}

/** True when a lesson is gentle enough for a short session: low effort and 5 minutes or less. */
export function isLowEffort(lesson: SessionLesson): boolean {
  return lesson.effort === "low" && lesson.durationMin <= MAX_LESSON_MIN;
}

/** The one thing a short session offers, or null when there is nothing to offer. */
export function sessionContent(input: SessionInput): SessionContent | null {
  const due = lowestFirst(input.due, MAX_DUE);
  if (due.length > 0) return { kind: "due", ids: due };
  if (input.nextClip) return { kind: "clip", missionId: input.nextClip };
  if (input.nextLesson && isLowEffort(input.nextLesson)) {
    return { kind: "lesson", lessonId: input.nextLesson.id };
  }
  const early = lowestFirst(input.learned, MAX_EARLY);
  if (early.length > 0) return { kind: "early", ids: early };
  return null;
}
