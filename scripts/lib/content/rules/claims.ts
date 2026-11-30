// Claim rules (CONT-02, CONT-05): every source a lesson cites resolves to the source registry
// (aliases through SOURCE_ALIASES.json), every cited id is listed in the spec's `sources[]` (the
// list the source line and chip numbers read from, 05-09), and a `<Rule>` cites only entries that
// carry both `effective_date` and `as_of`, the two dates of the rule card. All read extractClaims.
// Messages follow UI-SPEC "Terminal copy". Erasable TypeScript only.
import { type Claim, contestedSides, extractClaims } from "../claims.ts";
import type { RegistryEntryLike } from "../curriculum.ts";
import {
  asNode,
  enclosingStep,
  isJsxElement,
  lineOf,
  type MdNode,
  stringAttribute,
  walk,
} from "../parse.ts";
import { lineIn } from "./ids.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";
import { isStaticSides } from "./safety.ts";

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
    // Only the first source is the dated Law; a `premierLeague` source after it has no effective date (08-17).
    for (const id of claim.sourceIds.slice(0, 1)) {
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

/** `sides={…}` written as an expression that is not a static literal: the mdx-code rule's to report. */
function computedSides(node: MdNode): boolean {
  const attribute = (node.attributes ?? []).find(
    (a) => a.type === "mdxJsxAttribute" && a.name === "sides",
  );
  const value = attribute?.value;
  return typeof value === "object" && value !== null && !isStaticSides(value);
}

/**
 * Every claim names its source (CONT-05, core value "every factual claim traceable"): a `<Fact>`
 * or `<Rule>` needs `source`, a `<Stat>` needs `source` plus `value` or `data`, and a `<Contested>`
 * needs at least two sides, each with a source. Without this an unsourced claim passes citation
 * (which only reads the ids that are there) and renders with no chip.
 */
function claimSource(lesson: LessonInput): Issue[] {
  if (lesson.parseError) return [];
  const issues: Issue[] = [];
  const add = (line: number, message: string) =>
    issues.push({ file: lesson.mdxPath, line, ruleId: "claim-source", message });
  for (const claim of lessonClaims(lesson)) {
    if (claim.component === "Contested") {
      if (claim.sourceIds.every((id) => id.trim() !== "")) continue;
      add(
        claim.line,
        `A side of <Contested> in step “${claim.stepId}” has no source. Give every side a source="<registry id>".`,
      );
      continue;
    }
    const sourced = claim.sourceIds.length > 0;
    const dataBound = claim.component === "Stat" && claim.dataRef !== null;
    if (!sourced && !dataBound) {
      add(
        claim.line,
        `<${claim.component}> in step “${claim.stepId}” has no source. Add source="<registry id>"${claim.component === "Stat" ? ' with value="…", or data="<dataset>/<version>/<file>#<field>"' : ""}.`,
      );
    }
  }
  walk(asNode(lesson.tree), (node, ancestors) => {
    if (!isJsxElement(node)) return;
    const stepId = enclosingStep(ancestors);
    if (node.name === "Stat") {
      const source = stringAttribute(node, "source");
      const data = stringAttribute(node, "data");
      const value = stringAttribute(node, "value");
      if (source && !data && (value === undefined || value.trim() === "")) {
        add(
          lineOf(node),
          `<Stat source="${source}"> in step “${stepId}” has no value. Add value="…" with the number the source gives.`,
        );
      }
      return;
    }
    if (node.name !== "Contested" || computedSides(node)) return;
    const sides = contestedSides(node).length;
    if (sides >= 2) return;
    add(
      lineOf(node),
      `<Contested> in step “${stepId}” has ${sides === 0 ? "no sides" : "only one side"}. A contested claim shows at least two sides, each with its own source.`,
    );
  });
  return issues;
}

export const claimsRules: readonly RuleEntry[] = [
  { id: "claim-source", run: claimSource },
  { id: "citation", run: citation },
  { id: "source-unlisted", run: sourceUnlisted },
  { id: "rule-dates", run: ruleDates },
];
