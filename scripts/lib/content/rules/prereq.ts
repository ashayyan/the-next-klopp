// Prerequisite rules (CONT-02 `prereq-cycle`): a lesson's prerequisites are lesson ids that exist,
// and they never lead back to the lesson. Unknown ids are reported first and left out of the
// graph; each cycle is reported once, at the lesson that sorts first in it (threat T-05-24).
// `prereq-shipped` (08-14, Pitfall 10): a shipped lesson's prerequisites are shipped, and a
// shippable lesson's prerequisites are shippable or shipped, so no learner waits on a lesson the
// build leaves out. The valid test fixtures are not part of the curriculum; an unknown prerequisite
// is `prereq-cycle`'s to report.
// Erasable TypeScript only.
import { findCycles } from "../graph.ts";
import { isStudyLesson, lineIn } from "./ids.ts";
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

/** The statuses a prerequisite may have, by the status of the lesson that needs it. */
const NEEDS: Readonly<Record<string, ReadonlySet<string>>> = {
  shipped: new Set(["shipped"]),
  shippable: new Set(["shippable", "shipped"]),
};

function prereqShipped(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const spec = lesson.spec;
  if (!spec || !isStudyLesson(lesson)) return [];
  const allowed = NEEDS[spec.status];
  if (allowed === undefined) return [];
  const status = new Map<string, string>();
  for (const other of ctx.lessons) {
    if (other.spec && isStudyLesson(other)) status.set(other.spec.id, other.spec.status);
  }
  const issues: Issue[] = [];
  for (const id of new Set(spec.prerequisites)) {
    const had = status.get(id);
    if (had === undefined || allowed.has(had)) continue;
    issues.push({
      file: lesson.specPath,
      line: lineIn(lesson.specText, id),
      ruleId: "prereq-shipped",
      message: `Lesson “${spec.id}” is ${spec.status} but its prerequisite “${id}” is not. Ship the prerequisite first or remove it.`,
    });
  }
  return issues;
}

export const prereqRules: readonly RuleEntry[] = [
  { id: "prereq-cycle", run: prereqCycle },
  { id: "prereq-shipped", run: prereqShipped },
];
