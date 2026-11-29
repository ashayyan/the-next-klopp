// The one definition of a lock-in question (D-12, 06-RESEARCH Pitfall 9): a quiz item named by a step
// whose stage is `lock-in`. The content validator counts them (`lock-in-count`) and the app counts the
// same set for the progress rings and the lesson-complete line; only these become review cards.
// A do-stage quiz item is practice, not a lock-in question. Pure and type-only, so both sides import it.
import type { LessonSpec } from "../schemas/lesson.ts";

/** The registered interactions that ask one quiz item, named by `props.itemId`. */
const ITEM_INTERACTIONS: ReadonlySet<string> = new Set([
  "quiz-choice",
  "tap-pitch",
  "arrange-shape",
]);

/** Distinct quiz item ids asked by lock-in steps, in step order; ids missing from quiz[] are left out. */
export function lockInQuestions(spec: Pick<LessonSpec, "steps" | "quiz">): string[] {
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
