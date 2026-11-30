// The one primary action on home (06-15, D-50, PROG-05), chosen from real progress in this order:
// resume an unfinished lesson, today's reviews when any are due, "Find your starting point" once after
// the app tour (07-18, D-37), the next lesson whose prerequisites are finished, else browse the tracks. Pure, so a unit test covers every case. `nextAction()` keeps
// its signature and still picks the next lesson; this wraps it with the resume and reviews cases.
//
// In a build that contains fixture lessons (the walker build) the next-lesson case falls back to the
// first unfinished fixture lesson when no shipped lesson qualifies, so the walker can exercise every
// case. The study and Vercel builds contain no fixtures, so that branch never applies there.
import type { LessonStage } from "../schemas/lesson.ts";
import { type NextAction, type NextActionLesson, nextAction } from "./nextAction.ts";
import { resolveSaved } from "./runtime/resume.ts";
import { RAIL_LABEL, railStepFor } from "./runtime/stages.ts";
import { timeLeftMin } from "./runtime/time.ts";
import { TRACKS } from "./tracks.ts";

/** The fields of a lesson entry home reads. */
export interface HomeLesson extends NextActionLesson {
  title: string;
  steps: readonly { id: string; stage: LessonStage }[];
}

/** The part of a stored `lessonProgress` row home reads. */
export interface SavedLesson {
  lessonId: string;
  stepId: string;
  stage: LessonStage;
  updatedAt: string;
  finishedAt?: string | undefined;
}

export interface HomeActionInput<L extends HomeLesson> {
  /** The lessons this build includes. */
  lessons: readonly L[];
  /** Included lesson ids in study order. */
  order: readonly string[];
  conceptSummaries?: Readonly<Record<string, string>>;
  /** The learner's checkpoints; rows of lessons outside this build are ignored. */
  progress: readonly SavedLesson[];
  /** Cards still to answer in today's queue (the daily cap already applied). */
  due: number;
  /**
   * The app tour lesson's id when this build has it (build data, never a literal: the content-leak
   * gate keeps the id of a lesson that is not shipped out of the shell). Without it there is no
   * placement case (07-18, D-37).
   */
  tourId?: string | null;
  /** True once any placement part was opened (hand-read from the stored row, 07-18). Absent means yes. */
  placementStarted?: boolean;
}

/** The track the tour and the Lesson Loop lesson belong to. */
const TRACK_ZERO = "t00-start-here";

export type HomeAction<L extends HomeLesson = HomeLesson> =
  | {
      kind: "resume";
      lesson: L;
      /** 0-based screen the learner left on. */
      stepIndex: number;
      total: number;
      minutesLeft: number;
      railLabel: string;
    }
  | { kind: "reviews"; n: number; minutes: number }
  /** Once, after the tour: the placement intro, until a part is opened or the loop lesson is finished (D-37). */
  | { kind: "placement" }
  | ({ kind: "next" } & NextAction<L>)
  | { kind: "all-done" }
  /** Lessons exist and none is open to start (a prerequisite is not shipped): point at the tracks. */
  | { kind: "browse" }
  /** The build has no lesson to offer. */
  | { kind: "empty" };

/** A review card takes about 20 seconds. */
const SECONDS_PER_CARD = 20;

/** Whole minutes for `n` cards, rounded up. */
export function reviewMinutes(n: number): number {
  return Math.ceil((Math.max(0, n) * SECONDS_PER_CARD) / 60);
}

/** The ids of the lessons with a finished checkpoint. */
export function finishedIds(progress: readonly SavedLesson[]): Set<string> {
  return new Set(progress.filter((row) => row.finishedAt !== undefined).map((r) => r.lessonId));
}

export interface Unfinished<L extends HomeLesson> {
  lesson: L;
  row: SavedLesson;
}

/** The most recently touched unfinished lesson of this build, or null. */
export function latestUnfinished<L extends HomeLesson>(
  lessons: readonly L[],
  progress: readonly SavedLesson[],
): Unfinished<L> | null {
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  let best: Unfinished<L> | null = null;
  for (const row of progress) {
    if (row.finishedAt !== undefined) continue;
    const lesson = byId.get(row.lessonId);
    if (!lesson) continue;
    if (
      best === null ||
      row.updatedAt > best.row.updatedAt ||
      (row.updatedAt === best.row.updatedAt && row.lessonId < best.row.lessonId)
    ) {
      best = { lesson, row };
    }
  }
  return best;
}

/** Where an unfinished lesson opens: the saved screen, or the first screen of its stage if it changed. */
export function resumePlace<L extends HomeLesson>(
  lesson: L,
  row: SavedLesson,
): { stepIndex: number; total: number; railLabel: string; stepId: string } {
  const { index } = resolveSaved(lesson.steps, null, { stepId: row.stepId, stage: row.stage });
  const step = lesson.steps[index];
  const stage = step?.stage ?? row.stage;
  return {
    stepIndex: index,
    total: lesson.steps.length,
    railLabel: RAIL_LABEL[railStepFor(stage)],
    stepId: step?.id ?? row.stepId,
  };
}

function nextOf<L extends HomeLesson>(lesson: L): NextAction<L> {
  return {
    lesson,
    trackTitle: TRACKS.find((t) => t.id === lesson.track)?.title ?? lesson.track,
    partLetter: lesson.chapter.replace(/^part-/, "").toUpperCase(),
    minutes: lesson.durationMin,
    summary: "",
  };
}

/** The lesson a "Start:" button opens: the next shipped lesson, or in a fixtures build the first unfinished fixture. */
export function nextLesson<L extends HomeLesson>(
  input: Pick<HomeActionInput<L>, "lessons" | "order" | "conceptSummaries">,
  finished: ReadonlySet<string>,
): NextAction<L> | null {
  const next = nextAction(input.lessons, input.order, finished, input.conceptSummaries ?? {});
  if (next) return next;
  const byId = new Map(input.lessons.map((lesson) => [lesson.id, lesson]));
  for (const id of input.order) {
    const lesson = byId.get(id);
    if (lesson?.fixture && !finished.has(id)) return nextOf(lesson);
  }
  return null;
}

/**
 * D-37, offered once: the tour is finished, no placement part was opened and no other Track 0 lesson
 * (the Lesson Loop) is finished. Nothing is stored and no counter nags: the offer ends by itself.
 */
function placementOffered<L extends HomeLesson>(
  input: HomeActionInput<L>,
  finished: ReadonlySet<string>,
): boolean {
  const { tourId } = input;
  if (!tourId || input.placementStarted !== false || !finished.has(tourId)) return false;
  return !input.lessons.some(
    (lesson) => lesson.track === TRACK_ZERO && lesson.id !== tourId && finished.has(lesson.id),
  );
}

export function homeAction<L extends HomeLesson>(input: HomeActionInput<L>): HomeAction<L> {
  const unfinished = latestUnfinished(input.lessons, input.progress);
  if (unfinished) {
    const place = resumePlace(unfinished.lesson, unfinished.row);
    return {
      kind: "resume",
      lesson: unfinished.lesson,
      stepIndex: place.stepIndex,
      total: place.total,
      minutesLeft: timeLeftMin(unfinished.lesson.durationMin, place.total, place.stepIndex),
      railLabel: place.railLabel,
    };
  }
  if (input.due > 0) return { kind: "reviews", n: input.due, minutes: reviewMinutes(input.due) };

  const finished = finishedIds(input.progress);
  if (placementOffered(input, finished)) return { kind: "placement" };
  const next = nextLesson(input, finished);
  if (next) return { kind: "next", ...next };

  const offered = input.lessons.filter((lesson) => lesson.fixture || lesson.status === "shipped");
  if (offered.length === 0) return { kind: "empty" };
  return offered.every((lesson) => finished.has(lesson.id))
    ? { kind: "all-done" }
    : { kind: "browse" };
}
