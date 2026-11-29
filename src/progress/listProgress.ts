// What the chapter and Tracks lists show next to a lesson (06-17, PROG-03): "Finished" or "In
// progress", and for a lesson with review cards how many are secure. Pure core plus one store reader
// the route loaders call. Never throws: an unreadable store reads as "nothing started", so a list row
// then adds nothing (an unstarted lesson shows no badge and no ring).

import { type MasteryLesson, partCounts } from "./mastery.ts";
import type { BadgeRow } from "./progressView.ts";
import type { CardRow, LessonProgressRow } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

/** What the list loaders hand to the pages: plain rows, safe to serialise. */
export interface ListProgress {
  lessonProgress: LessonProgressRow[];
  cards: CardRow[];
  badges: BadgeRow[];
}

export interface RowProgress {
  /** `none` for a lesson the learner has not started. */
  status: "finished" | "in-progress" | "none";
  /** Secure cards `s` of the lesson's lock-in questions `c`; absent without review cards. */
  counts?: { s: number; c: number };
}

/** The progress of an empty or unreadable store. */
export function emptyListProgress(): ListProgress {
  return { lessonProgress: [], cards: [], badges: [] };
}

/**
 * The row state of one lesson. Counts exist only for a started lesson that has at least one review
 * card and asks at least one lock-in question: a lesson with no cards shows its badge and no ring.
 */
export function lessonRowProgress(
  lesson: MasteryLesson,
  progress: Pick<ListProgress, "lessonProgress" | "cards">,
): RowProgress {
  const saved = progress.lessonProgress.find((row) => row.lessonId === lesson.id);
  if (!saved) return { status: "none" };
  const status = saved.finishedAt !== undefined ? "finished" : "in-progress";
  const own = progress.cards.filter((card) => card.lessonId === lesson.id);
  const { s, l, c } = partCounts([lesson], own);
  if (c === 0 || s + l === 0) return { status };
  return { status, counts: { s, c } };
}

/** The ids of the finished lessons in a progress. */
export function finishedSet(progress: Pick<ListProgress, "lessonProgress">): Set<string> {
  return new Set(
    progress.lessonProgress
      .filter((row) => row.finishedAt !== undefined)
      .map((row) => row.lessonId),
  );
}

/** A stored `badge:<groupId>` row with the shape the writer produces (T-06-40: nothing else is read). */
function isBadgeRow(row: { key: string; value: unknown }): row is BadgeRow {
  if (!row.key.startsWith("badge:")) return false;
  const v = row.value as { earnedAt?: unknown; lessonIds?: unknown } | null;
  return (
    v !== null &&
    typeof v === "object" &&
    typeof v.earnedAt === "string" &&
    Array.isArray(v.lessonIds) &&
    v.lessonIds.every((id) => typeof id === "string")
  );
}

/** Reads the lesson checkpoints, the cards and the stored badges. Never throws. */
export async function readListProgress(store?: ProgressStore): Promise<ListProgress> {
  try {
    const target = store ?? (await getProgressStore());
    const [lessonProgress, cards, settingRows] = await Promise.all([
      target.lessonProgress.toArray(),
      target.cards.toArray(),
      target.settings.toArray(),
    ]);
    const badges = settingRows.flatMap((row) => (isBadgeRow(row) ? [row] : []));
    return { lessonProgress, cards, badges };
  } catch {
    return emptyListProgress();
  }
}
