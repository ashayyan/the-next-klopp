// Screen-length rules (CONT-02): a step is at most 60 visible words (the ADHD-first limit of
// PROJECT.md) and its ## heading at most 8 (UI-SPEC "Typography"). Both use the one word count the
// review step-words check uses (scripts/lib/words.ts), so the validator and the browser audit
// cannot disagree. Messages follow UI-SPEC "Terminal copy". Erasable TypeScript only.
import { countWords } from "../../words.ts";
import type { Issue, LessonInput, RuleEntry } from "./index.ts";

export const MAX_STEP_WORDS = 60;
export const MAX_HEADING_WORDS = 8;

function screenWords(lesson: LessonInput): Issue[] {
  if (lesson.parseError) return [];
  return lesson.steps
    .filter((step) => step.words > MAX_STEP_WORDS)
    .map((step) => ({
      file: lesson.mdxPath,
      line: step.line,
      ruleId: "screen-words",
      message: `Step “${step.id}” has ${step.words} words; the limit is ${MAX_STEP_WORDS}. Cut ${step.words - MAX_STEP_WORDS} words or split the step in two.`,
    }));
}

function headingWords(lesson: LessonInput): Issue[] {
  if (lesson.parseError) return [];
  const issues: Issue[] = [];
  for (const step of lesson.steps) {
    if (step.heading === null) continue;
    const words = countWords(step.heading);
    if (words <= MAX_HEADING_WORDS) continue;
    issues.push({
      file: lesson.mdxPath,
      line: step.line,
      ruleId: "heading-words",
      message: `Step “${step.id}” has a ${words}-word heading; the limit is ${MAX_HEADING_WORDS}. Shorten the heading.`,
    });
  }
  return issues;
}

export const wordsRules: readonly RuleEntry[] = [
  { id: "screen-words", run: screenWords },
  { id: "heading-words", run: headingWords },
];
