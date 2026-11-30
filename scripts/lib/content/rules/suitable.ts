// Source suitability rule (ADR 0019): a registry entry marked `unsuitable` (for example
// `gambling-promotion`: the cited page carries a paid link to a casino or bookmaker) is never
// cited or linked by shipped content, even when what it says is true. The learner is Saudi-based
// and the "Sources" link sends them to the page, so the page itself must be fit to open. The rule
// reads every place content cites a source: lesson specs and MDX claims, the placement items, the
// PFSA course list (content/pfsa/pfsa.json), glossary entries, role cards, chapter wrap-ups and Watch Gym missions. Erasable TypeScript only.
import type { RegistryEntryLike } from "../curriculum.ts";
import { lessonClaims, resolveSource } from "./claims.ts";
import { lineIn } from "./ids.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";

const RULE_ID = "source-suitable";

/** The reason an entry is marked unsuitable, or `null` for a source that may be cited. */
export function unsuitableReason(entry: RegistryEntryLike | undefined): string | null {
  const reason = entry?.unsuitable;
  return typeof reason === "string" && reason !== "" ? reason : null;
}

/** Every string in a `sources` array anywhere in a parsed content file, in file order. */
function sourcesIn(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const v of value) sourcesIn(v, out);
  } else if (value !== null && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) {
      if (key === "sources" && Array.isArray(v)) {
        for (const id of v) if (typeof id === "string") out.push(id);
      } else {
        sourcesIn(v, out);
      }
    }
  }
  return out;
}

function message(id: string, entry: RegistryEntryLike, reason: string): string {
  return `Source “${id}” is marked unsuitable (${reason}) in research/SOURCE_REGISTRY.json (${entry.title}). Cite a different source for this claim; do not link a page that promotes ${reason === "gambling-promotion" ? "gambling" : reason}.`;
}

function check(
  ids: readonly string[],
  ctx: RuleContext,
  file: string,
  text: string,
  fallbackLine?: (id: string) => number,
): Issue[] {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const entry = resolveSource(id, ctx);
    const reason = unsuitableReason(entry);
    if (entry === undefined || reason === null) continue;
    issues.push({
      file,
      line: fallbackLine ? fallbackLine(id) : lineIn(text, id),
      ruleId: RULE_ID,
      message: message(id, entry, reason),
    });
  }
  return issues;
}

function lessonSources(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const fromSpec = check(lesson.spec?.sources ?? [], ctx, lesson.specPath, lesson.specText);
  const issues = [...fromSpec];
  for (const claim of lessonClaims(lesson)) {
    for (const issue of check(claim.sourceIds, ctx, lesson.mdxPath, "", () => claim.line)) {
      issues.push(issue);
    }
  }
  return issues;
}

function contentFiles(ctx: RuleContext): Issue[] {
  const issues: Issue[] = [];
  // The chapter wrap-up model answers cite `sources` too (08-14, T-08-32).
  const files = [ctx.placement, ctx.glossary, ctx.roleCards, ctx.chapters];
  for (const input of files) {
    if (input === null || input.data === null) continue;
    issues.push(...check(sourcesIn(input.data), ctx, input.file, input.text));
  }
  // The Watch Gym mission questions cite `sources` (ADR 0019 holds for the reveal text too).
  for (const mission of ctx.missions) {
    if (mission.data === null) continue;
    issues.push(...check(sourcesIn(mission.data), ctx, mission.file, mission.text));
  }
  // The PFSA list cites one `source`, not a `sources` array.
  const pfsa = ctx.pfsa;
  if (pfsa != null && pfsa.data != null) {
    issues.push(...check([pfsa.data.source], ctx, pfsa.file, pfsa.text));
  }
  return issues;
}

export const suitableRules: readonly RuleEntry[] = [
  { id: RULE_ID, run: lessonSources, runOnce: contentFiles },
];
