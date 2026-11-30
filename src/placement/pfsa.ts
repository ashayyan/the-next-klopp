// The PFSA course question (D-26): which boxes exclude which, what a saved answer looks like and the
// one line per matched track that the map shows afterwards. Pure: no React, Dexie or virtual module,
// so the card, the /goals editor (07-14) and the tests share one rule. The answer has one home,
// `placement.pfsa` in the placement row; nothing here stores anything.
import type { PlacementValue } from "../progress/schema.ts";

/** The names of the two answers that are not a course. Course ids are kebab ids from the build and never equal these. */
export const NONE_ID = "none";
export const NOT_SURE_ID = "not-sure";

export type PfsaAnswer = NonNullable<PlacementValue["pfsa"]>;

/** What is ticked on the card: course ids, or "None", or "Not sure". At most one of the three kinds. */
export interface PfsaSelection {
  courses: readonly string[];
  none: boolean;
  unsure: boolean;
}

export const EMPTY_SELECTION: PfsaSelection = { courses: [], none: false, unsure: false };

/** The names of the ticked boxes, for a checkbox group's value list. */
export function selectedNames(selection: PfsaSelection): string[] {
  return [
    ...selection.courses,
    ...(selection.none ? [NONE_ID] : []),
    ...(selection.unsure ? [NOT_SURE_ID] : []),
  ];
}

/**
 * The selection after one box changes. Ticking "None" clears the courses and "Not sure"; ticking
 * "Not sure" clears the courses and "None"; ticking a course clears both of them. Unticking a ticked
 * box just clears it.
 */
export function toggle(selection: PfsaSelection, id: string): PfsaSelection {
  if (id === NONE_ID) {
    return selection.none ? EMPTY_SELECTION : { courses: [], none: true, unsure: false };
  }
  if (id === NOT_SURE_ID) {
    return selection.unsure ? EMPTY_SELECTION : { courses: [], none: false, unsure: true };
  }
  const courses = selection.courses.includes(id)
    ? selection.courses.filter((course) => course !== id)
    : [...selection.courses, id];
  return { courses, none: false, unsure: false };
}

/** True when no box is ticked. */
export function isEmpty(selection: PfsaSelection): boolean {
  return selection.courses.length === 0 && !selection.none && !selection.unsure;
}

/** The stored answer of a selection, or null for an empty one (nothing is stored then). */
export function toAnswer(selection: PfsaSelection): PfsaAnswer | null {
  if (isEmpty(selection)) return null;
  return {
    asked: true,
    courses: [...selection.courses],
    ...(selection.none ? { none: true as const } : {}),
    ...(selection.unsure ? { unsure: true as const } : {}),
  };
}

/** The answer of a learner who skipped: asked, nothing ticked. */
export const SKIPPED_ANSWER: PfsaAnswer = { asked: true, courses: [], skipped: true };

/**
 * The selection a stored answer shows. Course ids the build does not know are dropped, so a forged or
 * old id is never drawn (T-07-17).
 */
export function fromAnswer(
  answer: PfsaAnswer | undefined,
  known: readonly { id: string }[],
): PfsaSelection {
  if (!answer) return EMPTY_SELECTION;
  const ids = new Set(known.map((course) => course.id));
  return {
    courses: answer.courses.filter((id) => ids.has(id)),
    none: answer.none === true,
    unsure: answer.unsure === true,
  };
}

/** The most lines the map shows for the PFSA answer. */
export const MAX_PFSA_LINES = 3;

/** A course of the build: the id, the name and the later track it leads to, where one exists. */
export interface PfsaCourseLike {
  id: string;
  name: string;
  track?: string;
}

/**
 * One line per matched track, at most three, in track order: "PFSA: {course names}. {Track title}
 * starts with a quick check." Courses without a track, ids not in the build and a track whose title
 * the build does not know add nothing. None, Not sure, a skip and no answer give no line. Names and
 * titles come from the build, never from the stored row (T-07-17).
 */
export function lines(
  answer: PfsaAnswer | undefined,
  courses: readonly PfsaCourseLike[],
  trackTitle: (trackId: string) => string | undefined,
): string[] {
  if (!answer || answer.none || answer.unsure || answer.skipped) return [];
  const byTrack = new Map<string, string[]>();
  for (const course of courses) {
    if (!answer.courses.includes(course.id) || course.track === undefined) continue;
    const names = byTrack.get(course.track) ?? [];
    names.push(course.name);
    byTrack.set(course.track, names);
  }
  return [...byTrack.keys()]
    .sort()
    .flatMap((track) => {
      const title = trackTitle(track);
      const names = byTrack.get(track);
      return title === undefined || names === undefined
        ? []
        : [`PFSA: ${names.join(", ")}. ${title} starts with a quick check.`];
    })
    .slice(0, MAX_PFSA_LINES);
}
