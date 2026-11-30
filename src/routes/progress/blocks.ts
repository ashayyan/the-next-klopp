// What the Tracks section of /progress shows, as plain data (06-14, D-31, D-32): one block per track
// with at least one lesson in this build, in track order; in the fixtures build one more block titled
// "Test fixtures" for the fixture lessons, which never count toward a real track (Phase 5 rule). Each
// block lists its parts with the exact secure / learning counts over the lock-in questions the part's
// lessons ask. Pure, so a unit test covers it; the page passes what `src/content/lessons.ts` holds.
import { chapterLessons, fixtureLessons } from "../../content/browse.ts";
import type { Curriculum } from "../../content/lessons.ts";
import { reviewQuestions } from "../../content/lockIn.ts";
import { now } from "../../progress/clock.ts";
import {
  badgeUpdates,
  type MasteryLesson,
  type PartCounts,
  partCounts,
  persistBadges,
  type TrackBadge,
  trackBadges,
} from "../../progress/mastery.ts";
import type { BadgeRow, ProgressView } from "../../progress/progressView.ts";
import type { CardRow } from "../../progress/schema.ts";
import type { ProgressStore } from "../../progress/store.ts";

/** The fields of a lesson entry the blocks read. */
export interface BlockLesson {
  id: string;
  title: string;
  track: string;
  chapter: string;
  durationMin: number;
  status: string;
  fixture: boolean;
  steps: Parameters<typeof reviewQuestions>[0]["steps"];
  quiz: Parameters<typeof reviewQuestions>[0]["quiz"];
}

export interface PartRow {
  /** Chapter id, `part-a`. */
  chapter: string;
  /** Part letter, `A`. */
  letter: string;
  counts: PartCounts;
}

export interface TrackBlock {
  id: string;
  title: string;
  /** True for the fixtures group. */
  fixtures: boolean;
  badge: TrackBadge;
  parts: PartRow[];
}

export interface BlockInput {
  lessons: readonly BlockLesson[];
  curriculum: Pick<Curriculum, "tracks">;
  order: readonly string[];
  finished: ReadonlySet<string>;
  cards: readonly CardRow[];
  badges: readonly BadgeRow[];
  at: Date;
}

const letterOf = (chapter: string): string => chapter.replace(/^part-/, "").toUpperCase();

const masteryOf = (lesson: BlockLesson): MasteryLesson => ({
  id: lesson.id,
  lockIn: reviewQuestions(lesson),
});

function partRows(
  lessons: readonly BlockLesson[],
  chapters: readonly string[],
  cards: readonly CardRow[],
) {
  return chapters.flatMap((chapter): PartRow[] => {
    const inPart = lessons.filter((lesson) => lesson.chapter === chapter);
    if (inPart.length === 0) return [];
    return [
      { chapter, letter: letterOf(chapter), counts: partCounts(inPart.map(masteryOf), cards) },
    ];
  });
}

/** The blocks of the page: real tracks in curriculum order, then the fixtures group when it exists. */
export function buildTrackBlocks(input: BlockInput): TrackBlock[] {
  const { lessons, curriculum, order, finished, cards, badges, at } = input;
  const groups: {
    id: string;
    title: string;
    fixtures: boolean;
    lessons: BlockLesson[];
    chapters: string[];
  }[] = [];
  for (const track of curriculum.tracks) {
    const inTrack = track.parts.flatMap((part) =>
      chapterLessons(lessons, order, track.id, part.chapter),
    );
    if (inTrack.length === 0) continue;
    groups.push({
      id: track.id,
      title: track.title,
      fixtures: false,
      lessons: inTrack,
      chapters: track.parts.map((part) => part.chapter),
    });
  }
  const fixtures = fixtureLessons(lessons);
  if (fixtures.length > 0) {
    groups.push({
      id: "fixtures",
      title: "Test fixtures",
      fixtures: true,
      lessons: fixtures,
      chapters: [...new Set(fixtures.map((lesson) => lesson.chapter))].sort(),
    });
  }
  const earned = trackBadges(
    groups.map((group) => ({ id: group.id, lessonIds: group.lessons.map((l) => l.id) })),
    finished,
    badges,
    at,
  );
  return groups.map((group, i) => ({
    id: group.id,
    title: group.title,
    fixtures: group.fixtures,
    badge: earned[i] as TrackBadge,
    parts: partRows(group.lessons, group.chapters, cards),
  }));
}

/** The lessons of a view the learner has finished. */
export function finishedOf(view: Pick<ProgressView, "lessonProgress">): Set<string> {
  return new Set(
    view.lessonProgress.filter((row) => row.finishedAt !== undefined).map((row) => row.lessonId),
  );
}

/** The blocks of a view, and the badge rows earned just now that are not stored yet. */
export function blocksOf(
  view: ProgressView,
  content: Pick<BlockInput, "lessons" | "curriculum" | "order">,
): { blocks: TrackBlock[]; updates: BadgeRow[] } {
  const blocks = buildTrackBlocks({
    ...content,
    finished: finishedOf(view),
    cards: view.cards,
    badges: view.badges,
    at: now(),
  });
  return { blocks, updates: badgeUpdates(blocks.map((block) => block.badge)) };
}

/**
 * Store the badges earned just now (the loader runs this before the page renders) and return the view
 * with them included. Earned facts are written once and never replaced (D-32).
 */
export async function withEarnedBadges(
  view: ProgressView,
  content: Pick<BlockInput, "lessons" | "curriculum" | "order">,
  store?: ProgressStore,
): Promise<ProgressView> {
  const { updates } = blocksOf(view, content);
  if (updates.length === 0) return view;
  await persistBadges(updates, store);
  return { ...view, badges: [...view.badges, ...updates] };
}
