// Number rules (CONT-02, threat T-05-29): no number reaches a learner without a source or an
// allowed kind. `bare-number` reports every digit run in a step's prose that sits outside a claim
// component that names its source (`<Fact>`, `<Stat>`, `<Rule>`, `<Contested>`), `<Num>`, code,
// or inline code. An unsourced claim component is no exemption (claim-source). `<Visual>` children
// are checked too: they render in the visual region of the same screen (WR-02).
// Formation strings (4-3-3, 4-2-3-1) and a leading ordinal of the step's ## heading ("1. First
// touch") are allowed. `num-kind` checks `<Num kind>` against the closed list of UI-SPEC; the list is
// not widened (05-CONTEXT), so "Law 10" belongs inside `<Rule>`. 05-RESEARCH Pattern 4.
// Known limit: number words ("ten") are not caught. Erasable TypeScript only.
import { contestedSides, dataRefOf } from "../claims.ts";
import { asNode, isJsxElement, lineOf, type MdNode, stringAttribute, walk } from "../parse.ts";
import { stepNodes } from "../steps.ts";
import type { Issue, LessonInput, RuleEntry } from "./index.ts";

export const NUM_KINDS = [
  "shirt",
  "ordinal",
  "formation",
  "time-in-lesson",
  "count-on-screen",
] as const;
const NUM_KIND_SET = new Set<string>(NUM_KINDS);

/** Claim components: their text is exempt only while the claim names a source (CR-01). */
const CLAIM_ELEMENTS = new Set(["Fact", "Stat", "Rule", "Contested"]);
/** Elements whose text carries its own allowed kind. */
const SKIPPED_ELEMENTS = new Set(["Num"]);
/** Nodes with no prose a learner reads as lesson text (code, expressions, raw html). */
const SKIPPED_NODES = new Set([
  "code",
  "inlineCode",
  "html",
  "yaml",
  "toml",
  "mdxjsEsm",
  "mdxFlowExpression",
  "mdxTextExpression",
]);

// Pattern 4 regex, with one change: the lookahead allows a sentence-ending full stop
// ("they switched to a 4-4-2.") and still rejects a decimal after the last digit ("4-3-3.5").
const FORMATION = /(?<![\p{Nd}.])\p{Nd}(?:[-–]\p{Nd}){2,4}(?!\p{Nd}|\.\p{Nd})/gu;
const LEADING_ORDINAL = /^\p{Nd}+[.)]\s/u;
const DIGITS = /\p{Nd}+/gu;

/**
 * A claim component that names its source: `source` (or `data` on a `<Stat>`), or, for a
 * `<Contested>`, at least two sides that each name one. An unsourced claim is no exemption: the
 * claim-source rule reports it, and its numbers stay bare.
 */
function sourcedClaim(n: MdNode): boolean {
  if (n.name === "Contested") {
    const sides = contestedSides(n);
    return sides.length >= 2 && sides.every((side) => side.source.trim() !== "");
  }
  const source = stringAttribute(n, "source")?.trim() ?? "";
  const data = n.name === "Stat" ? dataRefOf(stringAttribute(n, "data")) : null;
  return source !== "" || data !== null;
}

function skipped(node: MdNode, ancestors: readonly MdNode[]): boolean {
  const hidden = (n: MdNode) =>
    SKIPPED_NODES.has(n.type) ||
    (isJsxElement(n) &&
      typeof n.name === "string" &&
      (SKIPPED_ELEMENTS.has(n.name) || (CLAIM_ELEMENTS.has(n.name) && sourcedClaim(n))));
  return hidden(node) || ancestors.some(hidden);
}

/** Blanks a match with spaces of the same length, so offsets and line counts stay put. */
const blank = (match: string) => match.replace(/[^\n]/g, " ");

function bareNumber(lesson: LessonInput): Issue[] {
  if (lesson.parseError) return [];
  const issues: Issue[] = [];
  for (const step of stepNodes(lesson.tree)) {
    const stepId = stringAttribute(step, "id") ?? "";
    const heading = (step.children ?? []).find((c) => c.type === "heading" && c.depth === 2);
    walk(step, (node, ancestors) => {
      // "1987. The year…" is an ordered list starting at 1987: the marker is a number the
      // learner reads (WR-03). A list counting from 1 is a plain numbered list.
      const list = node as MdNode & { ordered?: boolean | null; start?: number | null };
      if (list.type === "list" && list.ordered === true && (list.start ?? 1) !== 1) {
        if (!skipped(node, ancestors)) {
          issues.push({
            file: lesson.mdxPath,
            line: lineOf(node, lineOf(step)),
            ruleId: "bare-number",
            message: `“${list.start}” in step “${stepId}” starts a numbered list, so it shows as a number with no source. Start the list at 1, or write the line as a sentence and wrap the number in a claim component.`,
          });
        }
        return;
      }
      if (node.type !== "text" || typeof node.value !== "string") return;
      if (skipped(node, ancestors)) return;
      let text = node.value.replace(FORMATION, blank);
      if (heading !== undefined && heading.children?.[0] === node) {
        text = text.replace(LEADING_ORDINAL, blank);
      }
      const start = lineOf(node, lineOf(step));
      for (const match of text.matchAll(DIGITS)) {
        const before = text.slice(0, match.index);
        const line = start + (before.match(/\n/g)?.length ?? 0);
        issues.push({
          file: lesson.mdxPath,
          line,
          ruleId: "bare-number",
          message: `“${match[0]}” in step “${stepId}” has no source. Wrap it in <Stat>, <Fact>, <Rule> or <Contested>, or in <Num kind="…"> if it is a shirt number, ordinal, formation, time in the lesson or a count on screen.`,
        });
      }
    });
  }
  return issues;
}

function numKind(lesson: LessonInput): Issue[] {
  if (lesson.parseError) return [];
  const issues: Issue[] = [];
  walk(asNode(lesson.tree), (node) => {
    if (!isJsxElement(node) || node.name !== "Num") return;
    const kind = stringAttribute(node, "kind") ?? "";
    if (NUM_KIND_SET.has(kind)) return;
    issues.push({
      file: lesson.mdxPath,
      line: lineOf(node),
      ruleId: "num-kind",
      message: `<Num kind="${kind}"> is not a known kind. Use shirt, ordinal, formation, time-in-lesson or count-on-screen.`,
    });
  });
  return issues;
}

export const numbersRules: readonly RuleEntry[] = [
  { id: "bare-number", run: bareNumber },
  { id: "num-kind", run: numKind },
];
