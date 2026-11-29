// The once-a-day start (06-13, PROG-02, D-28, D-39): at the first queue build of a learner day, the
// due cards beyond the daily cap get a later due day, a few a day, before today's queue is built. A
// learner back after a long break therefore sees a normal, small day and never a pile.
//
// Only each moved card's `dueDay` and `fsrs.dueAt` are rewritten, in one transaction, and only for a
// card that has not been reviewed since it was read (T-06-36). The start remembers nothing: the
// learner day's `queue` snapshot, which `todayQueue` stores right after it, is the marker, so no
// setting or field names the gap, the number of cards moved or the days away (D-40, T-06-37). The
// function returns nothing, so there is no count to show. ts-fsrs is reached only through `import()`
// (ADR 0013).
import { lessons as buildLessons } from "../content/lessons.ts";
import { now as clockNow } from "./clock.ts";
import { dayKey } from "./days.ts";
import { type BuildLesson, dueToday, inBuild } from "./dueCards.ts";
import { MAX_QUEUE, spreadOverflow } from "./overflow.ts";
import { readQueue, SETTING_DEFAULTS } from "./settings.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

export interface DayStartInput {
  /** The instant to read the learner day from; defaults to the progress clock. */
  now?: Date;
  /** "Reviews a day"; defaults to the setting's default. */
  cap?: number;
  /** Lessons of this build; cards of other lessons are left alone. Tests pass their own. */
  available?: readonly BuildLesson[];
  store?: ProgressStore;
}

/**
 * Spread the overflow of today's due cards over the following days, once per learner day: a no-op
 * when today's queue already exists, and idempotent when it does not (nothing moves a second time).
 */
export async function runDayStart(input: DayStartInput = {}): Promise<void> {
  const store = input.store ?? (await getProgressStore());
  const today = dayKey(input.now ?? clockNow());
  const queue = await readQueue(store);
  if (queue && queue.day === today) return;

  const cap = Math.max(0, Math.min(Math.floor(input.cap ?? SETTING_DEFAULTS.reviewCap), MAX_QUEUE));
  const available = input.available ?? buildLessons;
  // Cards of lessons or items outside this build cannot be shown, so they neither count nor move.
  const cards = (await store.cards.toArray()).filter((card) => inBuild(card, available));
  if (dueToday(cards, today).length <= cap) return;

  // ts-fsrs is resolved before the transaction opens (a nested async helper ends it early).
  const { retrievability } = await import("./fsrs.ts");
  const scores = new Map<string, number>();
  for (const card of dueToday(cards, today)) {
    try {
      scores.set(card.cardId, await retrievability(card, today));
    } catch {
      // A card with an unreadable state stays where it is (T-06-34).
    }
  }
  const changed = spreadOverflow(
    cards,
    today,
    cap,
    (card) => scores.get(card.cardId) ?? Number.NaN,
  );
  if (changed.length === 0) return;

  await store.transaction(async (tx) => {
    for (const row of changed) {
      const stored = await tx.cards.get(row.cardId);
      // Reviewed in another tab since it was read: its new schedule stands.
      if (!stored || stored.fsrs.lastReviewAt !== row.fsrs.lastReviewAt) continue;
      if (stored.fsrs.reps !== row.fsrs.reps) continue;
      await tx.cards.put(row);
    }
  });
}
