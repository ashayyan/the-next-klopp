// Prerequisite rules (CONT-02 `prereq-cycle`): a lesson's prerequisites are lesson ids that exist,
// and they never lead back to the lesson. Unknown ids are reported first and left out of the
// graph; each cycle is reported once, at the lesson that sorts first in it (threat T-05-24).
// Erasable TypeScript only.
import { findCycles } from "../graph.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";

interface PrereqGraph {
  ids: Set<string>;
  cycles: string[][];
}

const cache = new WeakMap<RuleContext, PrereqGraph>();

function graphOf(ctx: RuleContext): PrereqGraph {
  const hit = cache.get(ctx);
  if (hit) return hit;
  const ids = new Set<string>();
  const edges = new Map<string, string[]>();
  for (const lesson of ctx.lessons) {
    if (!lesson.spec) continue;
    ids.add(lesson.spec.id);
    edges.set(lesson.spec.id, [...(edges.get(lesson.spec.id) ?? []), ...lesson.spec.prerequisites]);
  }
  const graph = { ids, cycles: findCycles(edges) };
  cache.set(ctx, graph);
  return graph;
}

/** 1-based line of the first `"needle"` in lesson.json; 1 if absent. */
function lineIn(specText: string, needle: string): number {
  const quoted = JSON.stringify(needle);
  const lines = specText.replace(/\r\n/g, "\n").split("\n");
  const at = lines.findIndex((l) => l.includes(quoted));
  return at === -1 ? 1 : at + 1;
}

/** `a needs b, and b needs a` / `a needs b, b needs c, and c needs a`. */
function describeCycle(cycle: readonly string[]): string {
  const steps = cycle.map((id, i) => `${id} needs ${cycle[(i + 1) % cycle.length]}`);
  if (steps.length === 1) return steps[0] as string;
  return `${steps.slice(0, -1).join(", ")}, and ${steps[steps.length - 1]}`;
}

function prereqCycle(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const spec = lesson.spec;
  if (!spec) return [];
  const { ids, cycles } = graphOf(ctx);
  const issues: Issue[] = [];
  for (const id of new Set(spec.prerequisites)) {
    if (ids.has(id)) continue;
    issues.push({
      file: lesson.specPath,
      line: lineIn(lesson.specText, id),
      ruleId: "prereq-cycle",
      message: `Prerequisite “${id}” is not a lesson. Fix the id or remove it.`,
    });
  }
  for (const cycle of cycles) {
    if (cycle[0] !== spec.id) continue;
    issues.push({
      file: lesson.specPath,
      line: lineIn(lesson.specText, cycle[1] ?? spec.id),
      ruleId: "prereq-cycle",
      message: `Prerequisites go in a circle: ${describeCycle(cycle)}. Remove one of them.`,
    });
  }
  return issues;
}

export const prereqRules: readonly RuleEntry[] = [{ id: "prereq-cycle", run: prereqCycle }];
