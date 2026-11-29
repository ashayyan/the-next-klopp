// lock-in-count (D-12, LRN-01): a lesson that is review, shippable or shipped asks 2 to 4 distinct
// lock-in questions, the "lock it in (2-4 retrieval questions)" of the Lesson Loop. Drafts are work in
// progress and are not held to it. Counted by the same helper the app uses (src/content/lockIn.ts).
// Issues point at the "quiz" key of lesson.json. Erasable TypeScript only.
import { lockInQuestions } from "../../../../src/content/lockIn.ts";
import type { Issue, LessonInput, RuleEntry } from "./index.ts";

const MIN = 2;
const MAX = 4;

/** 1-based line of the `"quiz"` key of lesson.json; 1 if absent. */
function quizKeyLine(specText: string): number {
  const index = specText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .findIndex((l) => l.includes('"quiz"'));
  return index < 0 ? 1 : index + 1;
}

function lockInCount(lesson: LessonInput): Issue[] {
  const spec = lesson.spec;
  if (!spec || spec.status === "draft") return [];
  const n = lockInQuestions(spec).length;
  if (n >= MIN && n <= MAX) return [];
  return [
    {
      file: lesson.specPath,
      line: quizKeyLine(lesson.specText),
      ruleId: "lock-in-count",
      message: `Lesson “${spec.id}” has ${n} lock-in questions; it needs ${MIN} to ${MAX}. Add or remove quiz items.`,
    },
  ];
}

export const lockInRules: readonly RuleEntry[] = [{ id: "lock-in-count", run: lockInCount }];
