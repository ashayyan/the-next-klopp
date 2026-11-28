// Props schemas of the registered interactions (CONT-03), keyed by registry id. Pure Zod and nothing
// else: the content validator imports this file under Node (scripts/lib/content/context.ts) to check
// every step's `interaction.props` without loading the UI, and the registry imports it for the
// runtime check (05-RESEARCH Pitfall 4). Word limits are validator checks, not refinements here, so
// this file stays free of the word counter. Erasable TypeScript only.
import { z } from "zod";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** `quiz-choice`: one item of the lesson's `quiz[]`, by id (rule `quiz-ref` checks it exists). */
export const quizChoiceProps = z.strictObject({ itemId: kebabId });

export type QuizChoiceProps = z.infer<typeof quizChoiceProps>;

/** Every registered interaction id and its props schema. The registry holds one entry per key. */
export const INTERACTION_PROPS: Readonly<Record<string, z.ZodType>> = {
  "quiz-choice": quizChoiceProps,
};

/** The first problem of a failed parse, as "<path>: <message>" (the path is left out at the root). */
export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "invalid settings";
  const path = issue.path.map(String).join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}
