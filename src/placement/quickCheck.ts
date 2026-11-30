// The "Skip to the quick check" offer (D-22). Pure: a lesson qualifies when every concept it teaches
// is Known on the learner's placement map, the learner has not started it, and it has a lock-in
// screen to land on. The offer hides and skips nothing: the lesson stays open and the lock-in
// questions still run and make their cards. Types only, so the lesson route can load it cheaply.
import type { ConceptState } from "./classify.ts";

/** The part of a lesson the offer reads. */
export interface QuickCheckLesson {
  concepts: readonly string[];
  steps: readonly { id: string; stage: string }[];
}

/**
 * The id of the first lock-in screen to open at, or `null` when the lesson is not offered: it was
 * started, one of its concepts is not Known (an override to known counts as known), or it has no
 * lock-in screen.
 */
export function quickCheckOffer(
  lesson: QuickCheckLesson,
  stateOf: (concept: string) => ConceptState,
  started: boolean,
): string | null {
  if (started || lesson.concepts.length === 0) return null;
  if (!lesson.concepts.every((concept) => stateOf(concept) === "known")) return null;
  return lesson.steps.find((step) => step.stage === "lock-in")?.id ?? null;
}
