// Lesson Loop order (CONT-02 `loop-stage`): the steps of a lesson run hook, see, touch, predict,
// reveal, do, lock-in, connect. A stage may repeat; every stage must appear; none may go back.
// Reads the stages from lesson.json (the MDX has none). Erasable TypeScript only.
import { LESSON_STAGES } from "../../../../src/schemas/lesson.ts";
import type { Issue, LessonInput, RuleEntry } from "./index.ts";

function loopStage(lesson: LessonInput): Issue[] {
  const spec = lesson.spec;
  if (!spec) return [];
  const issues: Issue[] = [];
  const present = new Set<string>(spec.steps.map((s) => s.stage));
  for (const stage of LESSON_STAGES) {
    if (present.has(stage)) continue;
    issues.push({
      file: lesson.specPath,
      line: 1,
      ruleId: "loop-stage",
      message: `Stage “${stage}” is missing. Add a step with stage “${stage}”; stages run ${LESSON_STAGES.join(", ")}.`,
    });
  }
  // Report a step that sits earlier in the loop than a step before it, at the later step.
  let deepest = -1;
  for (const step of spec.steps) {
    const index = LESSON_STAGES.indexOf(step.stage);
    if (index < deepest) {
      const screen = step.screen ?? step.id;
      const mdxStep = lesson.steps.find((s) => s.id === screen);
      issues.push({
        file: mdxStep ? lesson.mdxPath : lesson.specPath,
        line: mdxStep ? mdxStep.line : 1,
        ruleId: "loop-stage",
        message: `Step “${step.id}” (stage “${step.stage}”) comes after a “${LESSON_STAGES[deepest]}” step, and stages never go back. Move the step earlier or change its stage.`,
      });
    } else {
      deepest = index;
    }
  }
  return issues;
}

export const loopRules: readonly RuleEntry[] = [{ id: "loop-stage", run: loopStage }];
