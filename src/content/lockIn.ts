// The one definition of a lock-in question (D-12, 06-RESEARCH Pitfall 9): a quiz item named by a step
// whose stage is `lock-in`. The content validator counts them (`lock-in-count`) and the app counts the
// same set for the progress rings and the lesson-complete line; only these (less the `review: false` items, see `reviewQuestions`) become review cards.
// A do-stage quiz item is practice, not a lock-in question. Pure and type-only, so both sides import it.

/**
 * The parts of a lesson these functions read. A full spec fits, and so does the eager lesson summary
 * (07-19 gap closure), which keeps each step's stage and item interaction and each item's type and
 * `review` flag, so the progress rings count the same questions without loading every lesson.
 */
export interface LockInSpec {
  steps: readonly {
    stage: string;
    interaction?: { id: string; props: object } | undefined;
  }[];
  quiz: readonly { id: string; type: string; review?: boolean | undefined }[];
}

/** The registered interactions that ask one quiz item, named by `props.itemId`. */
const ITEM_INTERACTIONS: ReadonlySet<string> = new Set([
  "quiz-choice",
  "tap-pitch",
  "arrange-shape",
]);

/** Distinct quiz item ids asked by lock-in steps, in step order; ids missing from quiz[] are left out. */
export function lockInQuestions(spec: LockInSpec): string[] {
  const known = new Set(spec.quiz.map((q) => q.id));
  const asked: string[] = [];
  for (const step of spec.steps) {
    if (step.stage !== "lock-in" || !step.interaction) continue;
    if (!ITEM_INTERACTIONS.has(step.interaction.id)) continue;
    const itemId = (step.interaction.props as { itemId?: unknown }).itemId;
    if (typeof itemId !== "string" || !known.has(itemId) || asked.includes(itemId)) continue;
    asked.push(itemId);
  }
  return asked;
}

/**
 * The lock-in questions that join the learner's reviews: `lockInQuestions` without the choice
 * items that opt out with `review: false` (D-13, 07-RESEARCH Pitfall 7). The progress ring, the
 * track rows and the progress blocks count these; the validator's `lock-in-count` keeps counting
 * every lock-in question, so an opted-out item still counts as a question of the lesson.
 */
export function reviewQuestions(spec: LockInSpec): string[] {
  const optedOut = new Set(
    spec.quiz.filter((q) => q.type === "choice" && q.review === false).map((q) => q.id),
  );
  return lockInQuestions(spec).filter((id) => !optedOut.has(id));
}

/** True when the lesson asks lock-in questions and every one of them opts out of reviews. */
export function allLockInReviewFree(spec: LockInSpec): boolean {
  const asked = lockInQuestions(spec);
  return asked.length > 0 && reviewQuestions(spec).length === 0;
}
