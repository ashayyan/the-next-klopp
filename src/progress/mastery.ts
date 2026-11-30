// Mastery from memory stability, and the track badge (PROG-03, D-31, D-32). Pure functions over rows
// the page has already read, so a unit test covers every rule.
//
// A card is "secure" when FSRS stability is 21 days or more, otherwise "learning". Stability is the
// memory's strength at the last review and does not fall while time passes, so a ring never shrinks
// because the learner was away. The ring's denominator is the number of lock-in questions the part's
// lessons ask in this build (`reviewQuestions`: lock-in questions less the `review: false` items): a card exists only after its first review, so
// counting cards would show a part as finished before most of it was seen (06-RESEARCH Q5).
//
// A track badge is an earned fact stored under `badge:<trackId>` with the date and the lesson ids of
// that moment. It is never removed; a lesson shipped later only adds a neutral "new" count.
import type { BadgeRow } from "./progressView.ts";
import type { CardRow } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

/** Stability, in days, from which a card counts as secure. */
export const SECURE_STABILITY_DAYS = 21;

export type CardState = "secure" | "learning";

/** Secure from 21 days of stability, else learning. A stability that is not a number is learning. */
export function cardState(card: Pick<CardRow, "fsrs">): CardState {
  return card.fsrs.stability >= SECURE_STABILITY_DAYS ? "secure" : "learning";
}

/** A lesson of a part with the lock-in question ids it asks (from `reviewQuestions`). */
export interface MasteryLesson {
  id: string;
  lockIn: readonly string[];
}

export interface PartCounts {
  /** Secure cards. */
  s: number;
  /** Cards still learning. */
  l: number;
  /** Lock-in questions in the part: the ring's denominator. */
  c: number;
}

/**
 * Secure and learning cards of a part, over the lock-in questions its lessons ask. A card counts only
 * for a question the lesson still asks, so a retired item or a lesson outside this build adds nothing.
 */
export function partCounts(
  lessons: readonly MasteryLesson[],
  cards: readonly CardRow[],
): PartCounts {
  const asked = new Map(lessons.map((lesson) => [lesson.id, new Set(lesson.lockIn)]));
  const c = lessons.reduce((sum, lesson) => sum + new Set(lesson.lockIn).size, 0);
  let s = 0;
  let l = 0;
  for (const card of cards) {
    if (!asked.get(card.lessonId)?.has(card.itemId)) continue;
    if (cardState(card) === "secure") s += 1;
    else l += 1;
  }
  return { s, l, c };
}

/**
 * The centre number of a ring. It rounds down, any secure card shows at least 1 %, and 100 % means
 * every card is secure, so "99 %" never hides a card that is not secure yet. The exact counts sit
 * beside the ring.
 */
export function ringPercent(secure: number, total: number): number {
  if (!(total > 0) || !(secure > 0)) return 0;
  if (secure >= total) return 100;
  return Math.min(99, Math.max(1, Math.floor((secure / total) * 100)));
}

// ---- track badges ---------------------------------------------------------------------------------

/** One group of lessons a badge is earned for: a track, or the fixtures group in the fixtures build. */
export interface BadgeGroup {
  id: string;
  /** The lessons of the group in this build, in study order. */
  lessonIds: readonly string[];
}

export interface TrackBadge {
  id: string;
  /** Lessons of the group in this build. */
  total: number;
  /** Of those, the lessons the learner has finished. */
  finished: number;
  /** "Track finished": earned now or stored earlier, never taken away. */
  earned: boolean;
  /** Lessons in this build that were not there when the badge was earned and are not finished yet. */
  newCount: number;
  /** The row to store when the badge was earned just now; absent when nothing needs writing. */
  update?: BadgeRow;
}

/** The setting key of a group's badge. */
export function badgeKey(groupId: string): string {
  return `badge:${groupId}`;
}

const MAX_BADGE_LESSONS = 200;

/**
 * The badge state of each group. A stored badge stays whatever the build holds now. Without one, the
 * badge is earned when the group has lessons and every one is finished; the returned `update` is the
 * row to store. A group with an unfinished lesson earns nothing and loses nothing.
 */
export function trackBadges(
  groups: readonly BadgeGroup[],
  finished: ReadonlySet<string>,
  stored: readonly BadgeRow[],
  at: Date,
): TrackBadge[] {
  const byKey = new Map(stored.map((row) => [row.key, row]));
  return groups.map((group) => {
    const total = group.lessonIds.length;
    const done = group.lessonIds.filter((id) => finished.has(id)).length;
    const row = byKey.get(badgeKey(group.id));
    if (row) {
      const known = new Set(row.value.lessonIds);
      const newCount = group.lessonIds.filter((id) => !known.has(id) && !finished.has(id)).length;
      return { id: group.id, total, finished: done, earned: true, newCount };
    }
    if (total > 0 && done === total) {
      const update: BadgeRow = {
        key: badgeKey(group.id),
        value: {
          earnedAt: at.toISOString(),
          lessonIds: group.lessonIds.slice(0, MAX_BADGE_LESSONS),
        },
      };
      return { id: group.id, total, finished: done, earned: true, newCount: 0, update };
    }
    return { id: group.id, total, finished: done, earned: false, newCount: 0 };
  });
}

/** The `badge:<trackId>` rows to write for badges earned just now. */
export function badgeUpdates(badges: readonly TrackBadge[]): BadgeRow[] {
  return badges.flatMap((badge) => (badge.update ? [badge.update] : []));
}

/**
 * Store badges earned just now, once: a row already stored is never replaced. One transaction; the
 * reads and writes inside it are all Dexie calls. Resolves false when nothing could be written.
 */
export async function persistBadges(
  rows: readonly BadgeRow[],
  store?: ProgressStore,
): Promise<boolean> {
  if (rows.length === 0) return true;
  try {
    const target = store ?? (await getProgressStore());
    await target.transaction(async (tx) => {
      for (const row of rows) {
        if ((await tx.settings.get(row.key)) === undefined) await tx.settings.put(row);
      }
    });
    return true;
  } catch {
    return false;
  }
}
