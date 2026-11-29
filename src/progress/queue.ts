// Today's review queue (PROG-02, D-28 to D-30, 06-RESEARCH Pattern 12). Pure functions pick the due
// cards, order them by how likely the learner is to have forgotten them, cut them at the daily cap
// and interleave them so neighbours come from different lessons and, when possible, different
// tracks. `todayQueue` snapshots the result in the `queue` setting for the learner day, so "Card 4 of
// 12 today" never shrinks as cards are answered.
//
// Nothing in this module returns how many due cards the cap left out: no overdue count and no
// backlog figure exist to be shown (D-40). The retrievability maths lives in fsrs.ts, which is
// reached only through `import()` (ADR 0013).
import { lessons as buildLessons } from "../content/lessons.ts";
import { now as clockNow } from "./clock.ts";
import { dayKey } from "./days.ts";
import type { CardRow } from "./schema.ts";
import { readQueue, SETTING_DEFAULTS } from "./settings.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

/** Cards of one learner day never exceed the largest "Reviews a day" option. */
export const MAX_QUEUE = 30;

/** The cards due on `todayKey` or earlier: `dueDay` is a learner-day key, so this is a string compare. */
export function dueToday(cards: readonly CardRow[], todayKey: string): CardRow[] {
  return cards.filter((card) => card.dueDay <= todayKey);
}

/** Chance of recall today for one card, 0 to 1; NaN or a throw means the card cannot be read. */
export type Retrievability = (card: CardRow) => number;

const byCardId = (a: CardRow, b: CardRow): number =>
  a.cardId < b.cardId ? -1 : a.cardId > b.cardId ? 1 : 0;

/**
 * Greedy interleave. The first card stays first. Each next card is the earliest remaining one from a
 * different lesson and a different track than the card before it; failing that, the earliest from a
 * different lesson; failing that, the earliest left. With every card from one lesson the order is
 * unchanged.
 */
export function interleave(cards: readonly CardRow[]): CardRow[] {
  const rest = [...cards];
  const out: CardRow[] = [];
  while (rest.length > 0) {
    const prev = out[out.length - 1];
    let at = 0;
    if (prev) {
      const otherLesson = (card: CardRow) => card.lessonId !== prev.lessonId;
      const both = rest.findIndex((card) => otherLesson(card) && card.track !== prev.track);
      const lesson = both >= 0 ? both : rest.findIndex(otherLesson);
      at = Math.max(0, lesson);
    }
    out.push(...rest.splice(at, 1));
  }
  return out;
}

/**
 * The day's queue: the due cards with the lowest retrievability first (ties by due day, then card
 * id), cut at `cap`, then interleaved. A card whose retrievability is not a finite number (a damaged
 * row, T-06-34) is left out rather than breaking the page.
 */
export function buildQueue(
  cards: readonly CardRow[],
  todayKey: string,
  cap: number,
  retr: Retrievability,
): CardRow[] {
  const scored: { card: CardRow; r: number }[] = [];
  for (const card of dueToday(cards, todayKey)) {
    let r: number;
    try {
      r = retr(card);
    } catch {
      continue;
    }
    if (Number.isFinite(r)) scored.push({ card, r });
  }
  scored.sort(
    (a, b) =>
      a.r - b.r ||
      (a.card.dueDay < b.card.dueDay ? -1 : a.card.dueDay > b.card.dueDay ? 1 : 0) ||
      byCardId(a.card, b.card),
  );
  const limit = Math.max(0, Math.min(Math.floor(cap), MAX_QUEUE));
  return interleave(scored.slice(0, limit).map((s) => s.card));
}

/** The part of a lesson that tells whether a card can be shown in this build. */
export type BuildLesson = {
  id: string;
  quiz: readonly { id: string }[];
};

/** True when the card's lesson and its quiz item are both in this build. */
export function inBuild(card: CardRow, available: readonly BuildLesson[] = buildLessons): boolean {
  const lesson = available.find((l) => l.id === card.lessonId);
  return lesson?.quiz.some((q) => q.id === card.itemId) === true;
}

/** The stored snapshot of a learner day, or null when none exists for `today` or it is unreadable. */
async function readSnapshot(
  store: ProgressStore,
  today: string,
): Promise<{ ids: string[]; answered: string[] } | null> {
  const value = await readQueue(store);
  return value && value.day === today ? { ids: value.ids, answered: value.answered } : null;
}

/** `limit` as the route reads it: a whole number from 1 to 30, or undefined for no limit. */
export function clampLimit(limit: number | undefined): number | undefined {
  if (limit === undefined || !Number.isFinite(limit)) return undefined;
  return Math.max(1, Math.min(MAX_QUEUE, Math.floor(limit)));
}

export interface TodayQueueInput {
  /** The instant to read the learner day from; defaults to the progress clock. */
  now?: Date;
  /** "Reviews a day"; defaults to the setting's default. */
  cap?: number;
  /** At most this many cards (1 to 30): the "3 review cards" first step. */
  limit?: number;
  /** Lessons of this build; tests pass their own. */
  available?: readonly BuildLesson[];
  store?: ProgressStore;
}

/** Today's queue in the order it is reviewed. No field holds a count of cards left out. */
export interface TodayQueue {
  day: string;
  /** The card ids in order. */
  ids: string[];
  /** The ids already answered today (a subset of `ids`). */
  answered: string[];
  /** The card rows of `ids`, in the same order. */
  cards: CardRow[];
}

/**
 * Reuse the learner day's snapshot, or build and store it on the first call of the day. Cards whose
 * lesson or item is not in this build are left out silently, before the cap is applied. An empty
 * queue is not stored, so a card that becomes due later the same day still shows up.
 */
export async function todayQueue(input: TodayQueueInput = {}): Promise<TodayQueue> {
  const store = input.store ?? (await getProgressStore());
  const today = dayKey(input.now ?? clockNow());
  const available = input.available ?? buildLessons;
  const cards = await store.cards.toArray();
  const byId = new Map(cards.map((card) => [card.cardId, card]));

  let snapshot = await readSnapshot(store, today);
  if (!snapshot) {
    const due = dueToday(cards, today).filter((card) => inBuild(card, available));
    const { retrievability } = await import("./fsrs.ts");
    const scores = new Map<string, number>();
    for (const card of due) {
      try {
        scores.set(card.cardId, await retrievability(card, today));
      } catch {
        // A card with an unreadable state is left out of the queue (T-06-34).
      }
    }
    const queue = buildQueue(
      due,
      today,
      input.cap ?? SETTING_DEFAULTS.reviewCap,
      (card) => scores.get(card.cardId) ?? Number.NaN,
    );
    snapshot = { ids: queue.map((card) => card.cardId), answered: [] };
    if (snapshot.ids.length > 0) {
      await store.settings.put({ key: "queue", value: { day: today, ...snapshot } });
    }
  }

  const max = clampLimit(input.limit);
  const kept = snapshot.ids.flatMap((id) => {
    const card = byId.get(id);
    return card && inBuild(card, available) ? [card] : [];
  });
  const shown = max === undefined ? kept : kept.slice(0, max);
  const ids = shown.map((card) => card.cardId);
  return {
    day: today,
    ids,
    answered: snapshot.answered.filter((id) => ids.includes(id)),
    cards: shown,
  };
}
