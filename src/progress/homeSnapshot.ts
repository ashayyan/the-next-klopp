// What home reads before its first render (06-15): the store status, the checkpoints of the lessons
// this build has, today's review count, the two day counts, the latest study day and the latest unit.
// One snapshot, so the one primary action and the recap are chosen from the same facts.
//
// A stored lesson id that this build does not have is dropped here (T-06-40); titles and headings
// come from the build, never from stored text. Never throws: a failed store reads as an empty
// snapshot with its status.
//
// Size (06-15): home is under the 220 KB shell budget, so this module imports no zod schema and no
// queue code. The queue, the once-a-day start (`runDayStart`, D-39) and the settings load through
// `homeReviews.ts` only when a card is due; the day's study unit is checked by hand.
//
// The short session (06-16, D-36) is decided here too, so home shows its button only when there is
// something to offer: `sessionContent` runs over the same cards with no retrievability (home needs
// the kind, not the order), and the scheduler is never loaded. A Watch Gym clip is the session when
// nothing is due and the build has a mission (08-31, WG-03): its id comes from the shell mission list
// and the latest `watch-gym` attempt of each clip, both read by hand (no zod, no mission chunk).

import { finishedIds, nextLesson, type SavedLesson } from "../content/homeAction.ts";
import {
  lessons as buildLessons,
  order as buildOrder,
  conceptSummaries,
} from "../content/lessons.ts";
import { sessionClipIds } from "../watch-gym/missions.ts";
import { nextClip } from "../watch-gym/select.ts";
import { now as clockNow } from "./clock.ts";
import { dayKey } from "./days.ts";
import { type BuildLesson, dueToday, inBuild } from "./dueCards.ts";
import type { CardRow } from "./schema.ts";
import { type SessionKind, sessionContent } from "./session.ts";
import { getProgressStore, type ProgressStore, type StoreStatus } from "./store.ts";
import { countStudyDays, type StudyDayCounts } from "./studyDays.ts";

/** The latest study unit (`lastUnit` setting): which kind, which day and where. */
export interface LastUnit {
  kind: "lesson-screen" | "review" | "short-session" | "watch-gym" | "chapter-end";
  day: string;
  lessonId?: string | undefined;
  stepId?: string | undefined;
  count?: number | undefined;
}

export interface HomeSnapshot {
  status: StoreStatus;
  /** The learner day the snapshot was read on. */
  today: string;
  /** Checkpoints of the lessons this build has. */
  progress: SavedLesson[];
  /** Cards still to answer in today's queue (the daily cap already applied). */
  due: number;
  counts: StudyDayCounts;
  /** What a short session would offer (D-36), or null when nothing qualifies: home then hides the button. */
  session: SessionKind | null;
  /** The latest learner day with at least one unit, or null when there is none. */
  lastStudyDay: string | null;
  lastUnit: LastUnit | null;
  /**
   * True once any placement part's status is not "not-started" (07-18, D-37). Read by hand from the
   * raw settings row: no zod schema and no placement module on home. A store that cannot be read says
   * true, so home keeps its Phase 6 order and offers nothing extra.
   */
  placementStarted: boolean;
}

/** The snapshot of an empty store. */
export function emptySnapshot(status: StoreStatus = "ready", today?: string): HomeSnapshot {
  return {
    status,
    today: today ?? dayKey(clockNow()),
    progress: [],
    due: 0,
    counts: { thisMonth: 0, total: 0 },
    session: null,
    lastStudyDay: null,
    lastUnit: null,
    placementStarted: status !== "ready",
  };
}

export interface HomeSnapshotInput {
  /** Lessons of this build; tests pass their own. */
  available?: readonly (BuildLesson & { id: string })[];
  /** Watch Gym mission ids of this build, in curriculum order; tests pass their own. */
  missionIds?: readonly string[];
  store?: ProgressStore;
}

/** The stored `lastUnit` value when it has the shape the schema writes, else null (T-06-40). */
export function lastUnitOf(row: { key?: unknown; value?: unknown } | undefined): LastUnit | null {
  if (row?.key !== "lastUnit") return null;
  const v = row.value as Record<string, unknown> | null;
  if (v === null || typeof v !== "object") return null;
  const kind = v.kind;
  if (
    kind !== "lesson-screen" &&
    kind !== "review" &&
    kind !== "short-session" &&
    kind !== "watch-gym" &&
    kind !== "chapter-end"
  ) {
    return null;
  }
  if (typeof v.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.day)) return null;
  const text = (x: unknown) => (typeof x === "string" && x.length <= 80 ? x : undefined);
  const count =
    typeof v.count === "number" && Number.isInteger(v.count) && v.count >= 0 ? v.count : undefined;
  return { kind, day: v.day, lessonId: text(v.lessonId), stepId: text(v.stepId), count };
}

/**
 * Whether the stored `placement` row shows any part opened. Anything unexpected reads as not started
 * and never throws (T-07-42); the row's own schema is not loaded here.
 */
export function placementStartedOf(row: { key?: unknown; value?: unknown } | undefined): boolean {
  if (row?.key !== "placement") return false;
  const parts = (row.value as { parts?: unknown } | null | undefined)?.parts;
  if (parts === null || typeof parts !== "object") return false;
  return Object.values(parts).some((part) => {
    const status = (part as { status?: unknown } | null)?.status;
    return typeof status === "string" && status !== "not-started";
  });
}

/** Cards still to answer today; the queue code loads only when a card is due. */
async function dueCount(
  store: ProgressStore,
  cards: readonly CardRow[],
  available: readonly BuildLesson[],
  today: string,
): Promise<number> {
  if (!dueToday(cards, today).some((card) => inBuild(card, available))) return 0;
  const { remainingReviews } = await import("./homeReviews.ts");
  return remainingReviews(store, available);
}

/**
 * The latest attempt instant of each Watch Gym clip, read from the raw rows (T-08-74). A row that
 * does not have the expected shape is skipped; a clip id that is not a mission is ignored later by
 * nextClip.
 */
export function lastPlayedOf(rows: readonly unknown[]): Map<string, string> {
  const latest = new Map<string, string>();
  for (const row of rows) {
    const r = row as { kind?: unknown; at?: unknown; payload?: { clipId?: unknown } | null } | null;
    if (r?.kind !== "watch-gym" || typeof r.at !== "string") continue;
    const clipId = r.payload?.clipId;
    if (typeof clipId !== "string") continue;
    const seen = latest.get(clipId);
    if (seen === undefined || r.at > seen) latest.set(clipId, r.at);
  }
  return latest;
}

/** The kind of short session the cards, clips and lessons allow today, or null (D-36). */
function sessionOffer(
  cards: readonly CardRow[],
  progress: readonly SavedLesson[],
  available: readonly BuildLesson[],
  today: string,
  clip: string | null,
): SessionKind | null {
  const shown = cards.filter((card) => inBuild(card, available));
  const next = nextLesson(
    { lessons: buildLessons, order: buildOrder, conceptSummaries },
    finishedIds(progress),
  );
  const content = sessionContent({
    due: dueToday(shown, today).map((card) => ({ id: card.cardId, r: 0 })),
    nextClip: clip,
    nextLesson: next
      ? { id: next.lesson.id, effort: next.lesson.effort, durationMin: next.lesson.durationMin }
      : null,
    learned: shown.filter((card) => card.dueDay > today).map((card) => ({ id: card.cardId, r: 0 })),
  });
  return content?.kind ?? null;
}

/**
 * The clip a short session would play, or null. The attempts read has its own guard (WR-05): a store
 * that cannot give its attempts says "no clip history", so the cards still decide what is due and what
 * the short session offers.
 */
async function clipToOffer(store: ProgressStore, order: readonly string[]): Promise<string | null> {
  if (order.length === 0) return null;
  try {
    return nextClip(order, lastPlayedOf(await store.attempts.toArray()));
  } catch {
    return nextClip(order, new Map());
  }
}

export async function homeSnapshot(input: HomeSnapshotInput = {}): Promise<HomeSnapshot> {
  try {
    const store = input.store ?? (await getProgressStore());
    const available = input.available ?? buildLessons;
    const today = dayKey(clockNow());
    const ids = new Set(available.map((lesson) => lesson.id));

    const [rows, days, unitRow, placementRow] = await Promise.all([
      store.lessonProgress.toArray(),
      store.studyDays.toArray(),
      store.settings.get("lastUnit"),
      store.settings.get("placement"),
    ]);
    const progress: SavedLesson[] = rows
      .filter((row) => ids.has(row.lessonId))
      .map((row) => ({
        lessonId: row.lessonId,
        stepId: row.stepId,
        stage: row.stage,
        updatedAt: row.updatedAt,
        finishedAt: row.finishedAt,
      }));
    const studied = days.filter((row) => row.units > 0).map((row) => row.day);
    const lastStudyDay = studied.sort().at(-1) ?? null;

    const lastUnit = lastUnitOf(unitRow);

    let due = 0;
    let session: SessionKind | null = null;
    try {
      const cards = await store.cards.toArray();
      const clip = await clipToOffer(store, input.missionIds ?? sessionClipIds());
      session = sessionOffer(cards, progress, available, today, clip);
      due = await dueCount(store, cards, available, today);
    } catch {
      // A failed queue read is "nothing due": home still shows a lesson to open.
    }
    return {
      status: store.status,
      today,
      progress,
      due,
      counts: countStudyDays(days, today),
      session,
      lastStudyDay,
      lastUnit,
      placementStarted: placementStartedOf(placementRow),
    };
  } catch {
    return emptySnapshot("unavailable");
  }
}
