// The recap on home after a gap (06-15, D-38, PROG-05, Success Criterion 5): the first visit on a
// new learner day after the last study day shows "Picking up from last time", or "Welcome back" once
// the last study day is 7 or more days back, with one memory cue that names the exact place and one
// easy first step. A visible cue of where you were shortens resumption (Altmann and Trafton; Monk et
// al. 2008), and a fresh-start framing after a lapse helps (Dai, Milkman and Riis 2014).
//
// The gap in learner days is computed here only to choose the heading and is never returned, stored
// or rendered: the result has no field that holds the number of days away (D-40). Nothing here counts
// what was not done, and the copy carries no guilt or catch-up framing (the banned phrases of D-40).
// Pure, so a unit test covers it. Titles and headings come from the build (T-06-40), never from stored text.
import {
  finishedIds,
  type HomeLesson,
  latestUnfinished,
  nextLesson,
  resumePlace,
  type SavedLesson,
} from "../content/homeAction.ts";
import { daysBetween } from "./days.ts";
import type { LastUnit } from "./homeSnapshot.ts";

/** "Welcome back" from this many learner days since the last study day. */
export const WELCOME_BACK_DAYS = 7;

export type RecapHeading = "Welcome back" | "Picking up from last time";

/** The one easy first step: its words and where it goes. */
export interface RecapPrimary {
  kind: "resume" | "reviews" | "next" | "browse";
  label: string;
  to: string;
}

/** What the recap card shows. There is deliberately no field for the gap. */
export interface Recap {
  heading: RecapHeading;
  /** The memory cue, one line. */
  cue: string;
  primary: RecapPrimary;
}

export interface RecapInput<L extends HomeLesson> {
  /** The learner day. */
  today: string;
  /** The latest learner day with a study unit, or null. */
  lastStudyDay: string | null;
  lastUnit: LastUnit | null;
  lessons: readonly L[];
  order: readonly string[];
  conceptSummaries?: Readonly<Record<string, string>>;
  progress: readonly SavedLesson[];
  /** Cards still to answer today (the cap already applied). */
  due: number;
  /** The heading of a screen as the lesson shows it. */
  headingOf: (lessonId: string, stepId: string) => string | undefined;
}

const cardWord = (k: number) => (k === 1 ? "1 card" : `${k} cards`);

/** The cue for an unfinished lesson: its title, the rail stage, the screen number and its heading. */
function screenCue<L extends HomeLesson>(
  lesson: L,
  row: SavedLesson,
  headingOf: RecapInput<L>["headingOf"],
): string {
  const place = resumePlace(lesson, row);
  const heading = headingOf(lesson.id, place.stepId);
  const where = `${place.railLabel} screen ${place.stepIndex + 1}`;
  return heading
    ? `Last time: “${lesson.title}”, ${where}: “${heading}”.`
    : `Last time: “${lesson.title}”, ${where}.`;
}

/** The most recently finished lesson of this build, or null. */
function lastFinished<L extends HomeLesson>(
  lessons: readonly L[],
  progress: readonly SavedLesson[],
): L | null {
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  let best: { lesson: L; at: string } | null = null;
  for (const row of progress) {
    const lesson = byId.get(row.lessonId);
    if (row.finishedAt === undefined || !lesson) continue;
    if (best === null || row.finishedAt > best.at) best = { lesson, at: row.finishedAt };
  }
  return best?.lesson ?? null;
}

function cueOf<L extends HomeLesson>(input: RecapInput<L>): string | null {
  const { lessons, progress, headingOf } = input;
  // Only a unit from the last study day says what the learner did last; an older one is not trusted.
  const unit = input.lastUnit?.day === input.lastStudyDay ? input.lastUnit : null;

  if (unit && (unit.kind === "review" || unit.kind === "short-session") && (unit.count ?? 0) > 0) {
    return `Last time: you reviewed ${cardWord(unit.count ?? 0)}.`;
  }
  if (unit?.kind === "lesson-screen" && unit.lessonId !== undefined) {
    const lesson = lessons.find((l) => l.id === unit.lessonId);
    const row = progress.find((r) => r.lessonId === unit.lessonId);
    if (lesson && row) {
      return row.finishedAt === undefined
        ? screenCue(lesson, row, headingOf)
        : `Last time: you finished “${lesson.title}”.`;
    }
  }
  // A Watch Gym clip or a chapter wrap-up (08-05) names no lesson screen, so the cue reads from the
  // saved places like an unreadable unit; the next action is unchanged by either kind.
  // No usable unit (an older export, or a lesson this build no longer has): read it from the saved places.
  const unfinished = latestUnfinished(lessons, progress);
  if (unfinished) return screenCue(unfinished.lesson, unfinished.row, headingOf);
  const finished = lastFinished(lessons, progress);
  return finished ? `Last time: you finished “${finished.title}”.` : null;
}

function primaryOf<L extends HomeLesson>(input: RecapInput<L>): RecapPrimary {
  const unfinished = latestUnfinished(input.lessons, input.progress);
  if (unfinished) {
    return {
      kind: "resume",
      label: `Resume: ${unfinished.lesson.title}`,
      to: `/learn/${unfinished.lesson.id}`,
    };
  }
  if (input.due > 0) {
    return { kind: "reviews", label: "Start with 3 review cards", to: "/review?limit=3" };
  }
  const next = nextLesson(input, finishedIds(input.progress));
  if (next)
    return { kind: "next", label: `Start: ${next.lesson.title}`, to: `/learn/${next.lesson.id}` };
  return { kind: "browse", label: "Browse the tracks", to: "/tracks" };
}

/**
 * The recap, or null when there is none to show: no study day yet, a study unit already today, or no
 * cue to give.
 */
export function recap<L extends HomeLesson>(input: RecapInput<L>): Recap | null {
  if (input.lastStudyDay === null || input.lastStudyDay >= input.today) return null;
  const cue = cueOf(input);
  if (cue === null) return null;
  // The gap is read once, for the heading, and goes no further.
  const heading: RecapHeading =
    daysBetween(input.lastStudyDay, input.today) >= WELCOME_BACK_DAYS
      ? "Welcome back"
      : "Picking up from last time";
  return { heading, cue, primary: primaryOf(input) };
}
