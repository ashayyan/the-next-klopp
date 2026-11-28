// Claim rules (CONT-02, CONT-05): every source a lesson cites resolves to the source registry
// (aliases through SOURCE_ALIASES.json), every cited id is listed in the spec's `sources[]` (the
// list the source line and chip numbers read from, 05-09), and a `<Rule>` cites only entries that
// carry both `effective_date` and `as_of`, the two dates of the rule card. All read extractClaims.
// Messages follow UI-SPEC "Terminal copy". Erasable TypeScript only.
import { type Claim, extractClaims } from "../claims.ts";
import type { RegistryEntryLike } from "../curriculum.ts";
import { lineIn } from "./ids.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";

/** The registry entry an id or alias names, or `undefined`. */
export function resolveSource(id: string, ctx: RuleContext): RegistryEntryLike | undefined {
  const canonical = ctx.aliases.aliases[id] ?? id;
  return ctx.registry.find((entry) => entry.id === canonical);
}

/** The claims of a lesson; none when the MDX did not parse (mdx-parse reports that). */
export function lessonClaims(lesson: LessonInput): Claim[] {
  return lesson.parseError ? [] : extractClaims(lesson.tree);
}

/** The registry id an id or alias stands for (the id itself when it is not an alias). */
function canonicalId(id: string, ctx: RuleContext): string {
  return ctx.aliases.aliases[id] ?? id;
}

function citationMessage(id: string): string {
  return `Source “${id}” is not in research/SOURCE_REGISTRY.json. Use a registry id or alias, or add the source to the registry first.`;
}

function citation(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const issues: Issue[] = [];
  for (const id of lesson.spec?.sources ?? []) {
    if (resolveSource(id, ctx)) continue;
    issues.push({
      file: lesson.specPath,
      line: lineIn(lesson.specText, id),
      ruleId: "citation",
      message: citationMessage(id),
    });
  }
  for (const claim of lessonClaims(lesson)) {
    for (const id of claim.sourceIds) {
      if (resolveSource(id, ctx)) continue;
      issues.push({
        file: lesson.mdxPath,
        line: claim.line,
        ruleId: "citation",
        message: citationMessage(id),
      });
    }
  }
  return issues;
}

/** sources[] is the complete list the source line and chip numbers read from (05-09). */
function sourceUnlisted(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const spec = lesson.spec;
  if (!spec) return [];
  const listed = new Set(spec.sources.map((id) => canonicalId(id, ctx)));
  const issues: Issue[] = [];
  for (const claim of lessonClaims(lesson)) {
    for (const id of claim.sourceIds) {
      if (listed.has(canonicalId(id, ctx))) continue;
      issues.push({
        file: lesson.mdxPath,
        line: claim.line,
        ruleId: "source-unlisted",
        message: `Source “${id}” is cited in step “${claim.stepId}” but missing from sources[] in lesson.json. Add it there.`,
      });
    }
  }
  return issues;
}

const RULE_DATE_FIELDS = ["effective_date", "as_of"] as const;

function ruleDates(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const issues: Issue[] = [];
  for (const claim of lessonClaims(lesson)) {
    if (claim.component !== "Rule") continue;
    for (const id of claim.sourceIds) {
      const entry = resolveSource(id, ctx);
      // An id that resolves to nothing is the citation rule's to report.
      if (!entry) continue;
      for (const field of RULE_DATE_FIELDS) {
        const value = entry[field];
        if (typeof value === "string" && value !== "") continue;
        issues.push({
          file: lesson.mdxPath,
          line: claim.line,
          ruleId: "rule-dates",
          message: `<Rule> in step “${claim.stepId}” cites “${id}”, which has no ${field}. Add the date to the registry entry first.`,
        });
      }
    }
  }
  return issues;
}

export const claimsRules: readonly RuleEntry[] = [
  { id: "citation", run: citation },
  { id: "source-unlisted", run: sourceUnlisted },
  { id: "rule-dates", run: ruleDates },
];
