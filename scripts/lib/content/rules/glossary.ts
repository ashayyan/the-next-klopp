// Glossary rules (LRN-02, D-13..D-15). `glossary-term` runs per lesson: every `<Term id>` names an
// entry of content/glossary.json, a step marks at most 3 terms, and only the first use of a term in
// a step is marked, so underlines never crowd a 60-word step. `glossary-definition` and
// `glossary-sources` check the glossary itself once per validation (`runOnce`): a definition is at
// most 30 words (the shared countWords rule), and every entry cites at least one registry source,
// so no definition ships untraceable. Messages are the 06-UI-SPEC terminal copy.
// Erasable TypeScript only.
import { countWords } from "../../words.ts";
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

/** Most terms a step may mark. */
export const MAX_TERMS_PER_STEP = 3;
/** Most words a glossary definition may hold. */
export const MAX_DEFINITION_WORDS = 30;

interface TermUse {
  id: string;
  step: string;
  line: number;
}

function termUses(lesson: LessonInput): TermUse[] {
  const uses: TermUse[] = [];
  walk(asNode(lesson.tree), (node: MdNode, ancestors) => {
    if (!isJsxElement(node) || node.name !== "Term") return;
    uses.push({
      id: stringAttribute(node, "id") ?? "",
      step: enclosingStep(ancestors),
      line: lineOf(node),
    });
  });
  return uses;
}

function glossaryTerm(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const issues: Issue[] = [];
  const glossary = ctx.glossary;
  // A glossary that breaks its schema is reported once by `glossary-definition`; its ids are not trusted here.
  const known =
    glossary === null ? new Set<string>() : new Set(glossary.data?.entries.map((e) => e.id));
  const checkIds = glossary === null || glossary.data !== null;
  const uses = termUses(lesson);

  if (checkIds) {
    for (const use of uses) {
      if (known.has(use.id)) continue;
      issues.push({
        file: lesson.mdxPath,
        line: use.line,
        ruleId: "glossary-term",
        message: `Term “${use.id}” in step “${use.step}” is not in content/glossary.json. Add it there first, or fix the id.`,
      });
    }
  }

  const byStep = new Map<string, TermUse[]>();
  for (const use of uses) byStep.set(use.step, [...(byStep.get(use.step) ?? []), use]);
  for (const [step, inStep] of byStep) {
    const seen = new Set<string>();
    let offender: TermUse | undefined;
    inStep.forEach((use, i) => {
      const repeated = seen.has(use.id);
      seen.add(use.id);
      if (offender === undefined && (repeated || i >= MAX_TERMS_PER_STEP)) offender = use;
    });
    if (offender === undefined) continue;
    issues.push({
      file: lesson.mdxPath,
      line: offender.line,
      ruleId: "glossary-term",
      message: `Step “${step}” marks ${inStep.length} terms; the limit is ${MAX_TERMS_PER_STEP}, and only the first use of a term. Unmark the rest.`,
    });
  }
  return issues;
}

function glossaryDefinition(ctx: RuleContext): Issue[] {
  const glossary = ctx.glossary;
  if (glossary === null) return [];
  if (glossary.data === null) {
    return [
      {
        file: glossary.file,
        line: 1,
        ruleId: "glossary-definition",
        message:
          "content/glossary.json breaks the glossary schema (schemas/glossary.schema.json). Fix it, then validate again.",
      },
    ];
  }
  const issues: Issue[] = [];
  for (const entry of glossary.data.entries) {
    const words = countWords(entry.definition);
    if (words <= MAX_DEFINITION_WORDS) continue;
    issues.push({
      file: glossary.file,
      line: lineIn(glossary.text, entry.id),
      ruleId: "glossary-definition",
      message: `Glossary term “${entry.id}” has a ${words}-word definition; the limit is ${MAX_DEFINITION_WORDS}. Cut ${words - MAX_DEFINITION_WORDS} words.`,
    });
  }
  return issues;
}

function glossarySources(ctx: RuleContext): Issue[] {
  const glossary = ctx.glossary;
  if (glossary?.data == null) return [];
  const registry = new Set(ctx.registry.map((r) => r.id));
  const issues: Issue[] = [];
  for (const entry of glossary.data.entries) {
    const cited = entry.sources.filter((id) => registry.has(ctx.aliases.aliases[id] ?? id));
    if (entry.sources.length > 0 && cited.length === entry.sources.length) continue;
    issues.push({
      file: glossary.file,
      line: lineIn(glossary.text, entry.id),
      ruleId: "glossary-sources",
      message: `Glossary term “${entry.id}” has no source. Add a registry id to its sources.`,
    });
  }
  return issues;
}

const none = (): Issue[] => [];

export const glossaryRules: readonly RuleEntry[] = [
  { id: "glossary-term", run: glossaryTerm },
  { id: "glossary-definition", run: none, runOnce: glossaryDefinition },
  { id: "glossary-sources", run: none, runOnce: glossarySources },
];
