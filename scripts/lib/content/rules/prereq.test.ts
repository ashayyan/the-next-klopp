// Edge cases of the prerequisite and template rules beyond the failing fixtures.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadLesson, loadSharedInputs } from "../context.ts";
import { formatIssue, type LessonInput, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const fx = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
const only = new Set(["prereq-cycle", "template-unbuilt"]);

function lessonWith(changes: Record<string, unknown>): LessonInput {
  if (!fx.spec) throw new Error("fixture lesson has no spec");
  const spec = { ...fx.spec, ...changes } as LessonInput["spec"];
  return { ...fx, spec, specText: JSON.stringify(spec, null, 2) };
}

function run(lessons: LessonInput[]): string[] {
  return runRules(
    { ...shared, lessons },
    RULES.filter((r) => only.has(r.id)),
  ).map(formatIssue);
}

const chain = (id: string, needs: string[]) => lessonWith({ id, prerequisites: needs });

describe("prereq-cycle", () => {
  it("passes an acyclic chain", () => {
    expect(run([chain("a", ["b"]), chain("b", ["c"]), chain("c", [])])).toEqual([]);
  });

  it("reports a self-reference as one lesson needing itself", () => {
    expect(run([chain("a", ["a"])])).toEqual([
      expect.stringContaining("Prerequisites go in a circle: a needs a. Remove one of them."),
    ]);
  });

  it("reports a three-cycle once, at the lesson that sorts first", () => {
    const lines = run([chain("c", ["a"]), chain("a", ["b"]), chain("b", ["c"])]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain(
      "Prerequisites go in a circle: a needs b, b needs c, and c needs a. Remove one of them.",
    );
  });

  it("reports an unknown prerequisite and leaves it out of the graph", () => {
    const lines = run([chain("a", ["ghost", "b"]), chain("b", [])]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("Prerequisite “ghost” is not a lesson. Fix the id or remove it.");
  });
});

describe("template-unbuilt", () => {
  it("fires for shippable and shipped lessons using an unbuilt template", () => {
    for (const template of ["case-study", "review", "capstone"]) {
      for (const status of ["shippable", "shipped"]) {
        expect(run([lessonWith({ template, status })])).toHaveLength(1);
      }
    }
  });

  it("ignores drafts, lessons in review and built templates", () => {
    expect(run([lessonWith({ template: "case-study", status: "draft" })])).toEqual([]);
    expect(run([lessonWith({ template: "capstone", status: "review" })])).toEqual([]);
    expect(run([lessonWith({ template: "regulation", status: "shipped" })])).toEqual([]);
  });
});
