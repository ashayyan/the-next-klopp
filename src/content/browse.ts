// Pure helpers for the browse pages (05-17): which lessons count toward a track or part, the
// "New" window and the What's new date. They take the build data as arguments, so the pages pass
// what `src/content/lessons.ts` holds and the unit tests pass a small made-up build.
// A fixture lesson never counts toward a track or part; it appears only in the Tracks page's
// "Test fixtures" group, in the fixtures build.
import type { CurriculumPart, CurriculumTrack } from "./lessons.ts";
import { TRACK_ZERO } from "./tracks.ts";

/** The fields of a lesson the browse pages read. */
export interface BrowseLesson {
  id: string;
  title: string;
  track: string;
  chapter: string;
  durationMin: number;
  status: string;
  fixture: boolean;
}

/** Lessons of the real curriculum in this build (fixtures left out). */
export function studyLessons<L extends BrowseLesson>(lessons: readonly L[]): L[] {
  return lessons.filter((lesson) => !lesson.fixture);
}

/** Fixture lessons in this build (empty outside the fixtures build). */
export function fixtureLessons<L extends BrowseLesson>(lessons: readonly L[]): L[] {
  return lessons.filter((lesson) => lesson.fixture);
}

/** How many lessons a track has in this build. */
export function trackLessonCount(lessons: readonly BrowseLesson[], trackId: string): number {
  return studyLessons(lessons).filter((lesson) => lesson.track === trackId).length;
}

/** How many lessons a part (chapter) has in this build. */
export function chapterLessonCount(
  lessons: readonly BrowseLesson[],
  trackId: string,
  chapter: string,
): number {
  return studyLessons(lessons).filter(
    (lesson) => lesson.track === trackId && lesson.chapter === chapter,
  ).length;
}

/** The track with this id, or `undefined`. The id is only compared, never used as a path. */
export function findTrack(
  tracks: readonly CurriculumTrack[],
  id: string | undefined,
): CurriculumTrack | undefined {
  return tracks.find((track) => track.id === id);
}

/** The part of a track with this chapter id, or `undefined`. */
export function findPart(
  track: CurriculumTrack,
  chapter: string | undefined,
): CurriculumPart | undefined {
  return track.parts.find((part) => part.chapter === chapter);
}

/**
 * True while the part has concepts no listed lesson covers yet (IN-11). Counts the union of the
 * lessons' concepts, not the lessons: one lesson may teach several concepts of its part (the
 * validator keeps every concept of a lesson in the lesson's own part).
 */
export function partHasMoreToCome(
  part: Pick<CurriculumPart, "conceptCount">,
  rows: readonly { concepts: readonly string[] }[],
): boolean {
  const covered = new Set(rows.flatMap((lesson) => lesson.concepts));
  return part.conceptCount > covered.size;
}

/** Concepts across all parts of a track. */
export function trackConceptCount(track: CurriculumTrack): number {
  return track.parts.reduce((sum, part) => sum + part.conceptCount, 0);
}

/** Included lessons of one part in study order (`order`), fixtures left out. */
export function chapterLessons<L extends BrowseLesson>(
  lessons: readonly L[],
  order: readonly string[],
  trackId: string,
  chapter: string,
): L[] {
  const position = new Map(order.map((id, i) => [id, i]));
  return studyLessons(lessons)
    .filter((lesson) => lesson.track === trackId && lesson.chapter === chapter)
    .sort(
      (a, b) =>
        (position.get(a.id) ?? Number.POSITIVE_INFINITY) -
        (position.get(b.id) ?? Number.POSITIVE_INFINITY),
    );
}

/** The window, in days before the build date, in which a lesson in What's new counts as new. */
export const NEW_WINDOW_DAYS = 14;

const DAY_MS = 86_400_000;

function dayNumber(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1) / DAY_MS;
}

/**
 * True when a What's new entry dated within the last 14 days of the build date lists the lesson.
 * An entry dated after the build date (a timezone edge) counts too.
 */
export function isNewLesson(
  lessonId: string,
  whatsNew: { entries: readonly { date: string; lessonIds: readonly string[] }[] },
  buildDate: string,
): boolean {
  return whatsNew.entries.some(
    (entry) =>
      entry.lessonIds.includes(lessonId) &&
      dayNumber(buildDate) - dayNumber(entry.date) <= NEW_WINDOW_DAYS,
  );
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** "2026-11-28" as "28 November 2026" (day month year, no weekday), without a locale or timezone. */
export function formatLongDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const month = MONTHS[(m ?? 1) - 1];
  return `${d} ${month} ${y}`;
}

/** What's new entries newest first; entries with the same date keep their file order. */
export function newestFirst<E extends { date: string }>(entries: readonly E[]): E[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) =>
      a.entry.date < b.entry.date ? 1 : a.entry.date > b.entry.date ? -1 : a.index - b.index,
    )
    .map(({ entry }) => entry);
}

/** The track whose page lists activities beside its lessons (D-36); one id in `tracks.ts`. */
export { TRACK_ZERO };

/** The fields of an activity the Track 0 page reads. */
export interface BrowseActivity {
  id: string;
  title: string;
  route: string;
  concept: string;
  durationMin?: number;
}

/** One row of the Track 0 page: a lesson (a link to /learn) or an activity (a link to its page). */
export type Track0Row<L, A> = { kind: "lesson"; lesson: L } | { kind: "activity"; activity: A };

/**
 * The rows of the Track 0 page in curriculum order: lessons of the track and its activities, sorted
 * by where their concept sits in the concept map (`conceptOrder` lists the track's concept ids in
 * that order; a lesson sits where its first concept does, as in the study order). A lesson comes
 * before an activity at the same place; unknown concepts go last. Fixture lessons never count. With
 * no Track 0 lesson in the build the list is empty, so the page keeps its "coming next" panel before
 * the lessons ship (UI-SPEC E12 empty): an activity never makes the track look started, and it never
 * changes the track badge, which counts shipped lessons only (D-32).
 */
export function track0Rows<
  L extends BrowseLesson & { concepts: readonly string[] },
  A extends BrowseActivity,
>(
  lessons: readonly L[],
  activities: readonly A[],
  conceptOrder: readonly string[],
): Track0Row<L, A>[] {
  const own = studyLessons(lessons).filter((lesson) => lesson.track === TRACK_ZERO);
  if (own.length === 0) return [];
  const at = (concept: string | undefined) => {
    const i = concept === undefined ? -1 : conceptOrder.indexOf(concept);
    return i === -1 ? Number.POSITIVE_INFINITY : i;
  };
  const rows: { at: number; rank: number; row: Track0Row<L, A> }[] = [
    ...own.map((lesson) => ({
      at: at(lesson.concepts[0]),
      rank: 0,
      row: { kind: "lesson" as const, lesson },
    })),
    ...activities.map((activity) => ({
      at: at(activity.concept),
      rank: 1,
      row: { kind: "activity" as const, activity },
    })),
  ];
  // Array.prototype.sort is stable, so equal places keep lesson-then-activity input order.
  return rows
    .sort((a, b) => (a.at === b.at ? a.rank - b.rank : a.at < b.at ? -1 : 1))
    .map((r) => r.row);
}

/**
 * Line 2 of an activity row (07-UI-SPEC "Track 0 page", 08-UI-SPEC "Track 4 page"): the placement says
 * it has 4 parts of about 3 minutes, the Watch Gym says "one clip at a time", an activity with a
 * length says "about {n} min", any other says only "Activity.".
 */
export function activityLine(activity: Pick<BrowseActivity, "id" | "durationMin">): string {
  if (activity.id === "placement") return "Activity, 4 parts of about 3 min.";
  if (activity.id === "watch-gym") return "Activity, one clip at a time.";
  return activity.durationMin === undefined
    ? "Activity."
    : `Activity, about ${activity.durationMin} min.`;
}
