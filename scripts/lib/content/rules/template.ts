// Template gate (CONT-02 `template-unbuilt`, UI-SPEC "Column spans by template"): review and
// capstone have no frame yet, so a lesson in either shippable state may not use them. Drafts and lessons in review may, and render in the concept frame with a dev notice.
// Erasable TypeScript only.
import type { Issue, LessonInput, RuleEntry } from "./index.ts";

const UNBUILT = new Set(["review", "capstone"]);
const GATED_STATUSES = new Set(["shippable", "shipped"]);

function templateUnbuilt(lesson: LessonInput): Issue[] {
  const spec = lesson.spec;
  if (!spec || !UNBUILT.has(spec.template) || !GATED_STATUSES.has(spec.status)) return [];
  const lines = lesson.specText.replace(/\r\n/g, "\n").split("\n");
  const at = lines.findIndex((l) => l.includes('"template"'));
  return [
    {
      file: lesson.specPath,
      line: at === -1 ? 1 : at + 1,
      ruleId: "template-unbuilt",
      message: `Template “${spec.template}” is not built yet, so this lesson can’t ship. Use concept, simulation, data-lab, case-study or regulation.`,
    },
  ];
}

export const templateRules: readonly RuleEntry[] = [
  { id: "template-unbuilt", run: templateUnbuilt },
];
