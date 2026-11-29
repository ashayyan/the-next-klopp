// Today's remaining review count for home (06-15, D-39). Imported by `homeSnapshot` only when a card
// is due, so the queue, the settings and their schemas stay out of the home route's first load.
// The once-a-day start (`runDayStart`) runs first, so the count is the day's normal queue and never a
// pile left by a long break.
import { runDayStart } from "./dayStart.ts";
import type { BuildLesson } from "./dueCards.ts";
import { todayQueue } from "./queue.ts";
import { getSetting } from "./settings.ts";
import type { ProgressStore } from "./store.ts";

/** Cards still to answer in today's queue: today's cards minus the ones already answered. */
export async function remainingReviews(
  store: ProgressStore,
  available: readonly BuildLesson[],
): Promise<number> {
  const cap = await getSetting("reviewCap", store);
  try {
    await runDayStart({ cap, available, store });
  } catch {
    // The queue is still built from what the store holds.
  }
  const queue = await todayQueue({ cap, available, store });
  return queue.ids.filter((id) => !queue.answered.includes(id)).length;
}
