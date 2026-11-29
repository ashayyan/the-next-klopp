// The daily cap and the overflow rule (D-28, D-39), apart from the queue and the once-a-day start so
// `queue.ts` and `dayStart.ts` both import from here and neither imports the other (WR-A01). Pure.
import { learnerDayDate } from "./days.ts";
import { dueToday } from "./dueCards.ts";
import type { CardRow } from "./schema.ts";

/** Cards of one learner day never exceed the largest "Reviews a day" option. */
export const MAX_QUEUE = 30;

/** Chance of recall today for one card, 0 to 1; NaN or a throw means the card cannot be read. */
export type Retrievability = (card: CardRow) => number;

const byCardId = (a: CardRow, b: CardRow): number =>
  a.cardId < b.cardId ? -1 : a.cardId > b.cardId ? 1 : 0;

/** The cap as a whole number from 0 to the largest queue. */
export function capOf(cap: number): number {
  return Number.isFinite(cap) ? Math.max(0, Math.min(Math.floor(cap), MAX_QUEUE)) : 0;
}

/**
 * The due cards with the lowest retrievability first (ties by due day, then card id). A card whose
 * retrievability is not a finite number (a damaged row, T-06-34) is left out rather than breaking the
 * page.
 */
export function dueByForgetting(
  cards: readonly CardRow[],
  todayKey: string,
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
  return scored.map((s) => s.card);
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** The learner-day key `n` days after `key` (noon UTC maths, so a daylight-saving change cannot shift it). */
function addDays(key: string, n: number): string {
  return new Date(learnerDayDate(key).getTime() + n * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The due cards beyond today's cap, moved to later days (D-28, D-39). The `cap` most forgotten cards
 * stay due today; the rest, most forgotten first, take the next days from tomorrow on, at most `cap`
 * on any day counting the cards already due there. Only `dueDay` and `fsrs.dueAt` (noon UTC of the
 * new day) change, so stability, difficulty, `lastReviewAt`, reps and lapses stay and the next
 * review measures the same elapsed time. Returns the changed rows only; with no more than `cap` due,
 * or when run again on the same day, it returns none. A card whose retrievability is unreadable is
 * left where it is. Nothing here returns how many cards moved.
 */
export function spreadOverflow(
  cards: readonly CardRow[],
  todayKey: string,
  cap: number,
  retr: Retrievability,
): CardRow[] {
  const limit = capOf(cap);
  if (limit === 0) return [];
  const overflow = dueByForgetting(cards, todayKey, retr).slice(limit);
  if (overflow.length === 0) return [];
  const load = new Map<string, number>();
  for (const card of cards) {
    if (card.dueDay > todayKey) load.set(card.dueDay, (load.get(card.dueDay) ?? 0) + 1);
  }
  const moved: CardRow[] = [];
  let offset = 1;
  for (const card of overflow) {
    while ((load.get(addDays(todayKey, offset)) ?? 0) >= limit) offset += 1;
    const day = addDays(todayKey, offset);
    load.set(day, (load.get(day) ?? 0) + 1);
    moved.push({
      ...card,
      dueDay: day,
      fsrs: { ...card.fsrs, dueAt: learnerDayDate(day).toISOString() },
    });
  }
  return moved;
}
