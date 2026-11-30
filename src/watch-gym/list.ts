// The words and rules of the Watch Gym list (08-13, UI-SPEC "Watch Gym list", D-34, D-36). Pure: no
// React and no store, so the unit tests and the page share one rule for each line.

/** The Watch Gym intro lesson (08-20): the list points at it only while it is not finished. */
export const INTRO_LESSON_ID = "one-question-clips";

/** Where "One clip, about 2 min" opens a mission: `?low=1` marks the low-energy session (D-36, 08-31). */
export function oneClipHref(missionId: string): string {
  return `/watch-gym/${missionId}?low=1`;
}

/**
 * True when the intro-lesson line shows: the lesson is in this build and not finished. A lesson this
 * build leaves out (a draft) has nowhere to link to, so the line is left out as well.
 */
export function showIntroLine(
  buildLessonIds: readonly string[],
  finishedLessonIds: ReadonlySet<string>,
): boolean {
  return buildLessonIds.includes(INTRO_LESSON_ID) && !finishedLessonIds.has(INTRO_LESSON_ID);
}

/** Whole seconds of a clip window, at least 1. */
export function clipSeconds(window: readonly [number, number]): number {
  return Math.max(1, Math.round(window[1] - window[0]));
}

/**
 * Line 2 of a row: "{scoreline}. About {n} s. {chapter title}". A part that is not known (a clip whose
 * scene is missing, a mission with no chapter) is left out; it never shows a placeholder.
 */
export function rowLine(parts: {
  scoreline?: string;
  seconds?: number;
  chapterTitle?: string;
}): string {
  const out: string[] = [];
  if (parts.scoreline) out.push(`${parts.scoreline}.`);
  if (parts.seconds !== undefined) out.push(`About ${parts.seconds} s.`);
  if (parts.chapterTitle) out.push(parts.chapterTitle);
  return out.join(" ");
}

export const NOT_PLAYED = "Not played yet";
