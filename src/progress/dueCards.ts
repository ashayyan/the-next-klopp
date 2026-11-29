// Which review cards are due and which can be shown in this build. Pure and free of the schema and
// settings modules, so home can tell "is anything due?" without loading them (06-15: the home route
// stays under the shell budget; the queue machinery is imported only when a card is due).
import { lessons as buildLessons } from "../content/lessons.ts";
import type { CardRow } from "./schema.ts";

/** The part of a lesson that tells whether a card can be shown in this build. */
export type BuildLesson = {
  id: string;
  quiz: readonly { id: string }[];
};

/** The cards due on `todayKey` or earlier: `dueDay` is a learner-day key, so this is a string compare. */
export function dueToday(cards: readonly CardRow[], todayKey: string): CardRow[] {
  return cards.filter((card) => card.dueDay <= todayKey);
}

/** True when the card's lesson and its quiz item are both in this build. */
export function inBuild(card: CardRow, available: readonly BuildLesson[] = buildLessons): boolean {
  const lesson = available.find((l) => l.id === card.lessonId);
  return lesson?.quiz.some((q) => q.id === card.itemId) === true;
}
