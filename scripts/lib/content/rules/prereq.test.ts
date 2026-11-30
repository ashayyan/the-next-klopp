// Edge cases of the prerequisite and template rules beyond the failing fixtures.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadContext, loadLesson, loadSharedInputs } from "../context.ts";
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

describe("prereq-shipped", () => {
  /** A lesson of the curriculum (not a valid test fixture) with a status and prerequisites. */
  const study = (id: string, status: string, needs: string[] = []): LessonInput => ({
    ...lessonWith({ id, status, prerequisites: needs }),
    fixture: false,
    dir: `content/tracks/t01-the-game/part-a/${id}`,
  });
  const shipped = (lessons: LessonInput[]) =>
    runRules(
      { ...shared, lessons },
      RULES.filter((r) => r.id === "prereq-shipped"),
    ).map(formatIssue);

  it("reports a shipped lesson whose prerequisite is a draft", () => {
    const out = shipped([study("a", "shipped", ["b"]), study("b", "draft")]);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(
      "prereq-shipped: Lesson “a” is shipped but its prerequisite “b” is not. Ship the prerequisite first or remove it.",
    );
  });

  it("reports a shipped lesson whose prerequisite is only shippable", () => {
    const out = shipped([study("a", "shipped", ["b"]), study("b", "shippable")]);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("Lesson “a” is shipped but its prerequisite “b” is not.");
  });

  it("reports a shippable lesson whose prerequisite is a draft or in review, with the same sentence", () => {
    for (const status of ["draft", "review"]) {
      const out = shipped([study("a", "shippable", ["b"]), study("b", status)]);
      expect(out).toHaveLength(1);
      expect(out[0]).toContain(
        "prereq-shipped: Lesson “a” is shippable but its prerequisite “b” is not. Ship the prerequisite first or remove it.",
      );
    }
  });

  it("accepts a shippable lesson after a shippable or a shipped one, and a shipped one after a shipped one", () => {
    expect(shipped([study("a", "shippable", ["b"]), study("b", "shippable")])).toEqual([]);
    expect(shipped([study("a", "shippable", ["b"]), study("b", "shipped")])).toEqual([]);
    expect(shipped([study("a", "shipped", ["b"]), study("b", "shipped")])).toEqual([]);
  });

  it("lets a draft or a lesson in review need anything", () => {
    expect(shipped([study("a", "draft", ["b"]), study("b", "draft")])).toEqual([]);
    expect(shipped([study("a", "review", ["b"]), study("b", "draft")])).toEqual([]);
  });

  it("leaves an unknown prerequisite to prereq-cycle", () => {
    expect(shipped([study("a", "shipped", ["ghost"])])).toEqual([]);
  });

  it("reports each prerequisite once, on the line of its id", () => {
    const a = study("a", "shipped", ["b", "b", "c"]);
    const out = shipped([a, study("b", "draft"), study("c", "shipped")]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatch(/^[^ ]+:\d+ prereq-shipped: /);
    expect(
      out[0]
        ?.split(" ")[0]
        ?.endsWith(`:${a.specText.split("\n").findIndex((l) => l.includes('"b"')) + 1}`),
    ).toBe(true);
  });

  it("ignores the valid test fixtures, and the real tree has no problem", () => {
    const fixture = { ...study("a", "shipped", ["b"]), fixture: true, dir: "content/_fixtures/a" };
    expect(shipped([fixture, study("b", "draft")])).toEqual([]);
    expect(
      runRules(
        loadContext(ROOT),
        RULES.filter((r) => r.id === "prereq-shipped"),
      ),
    ).toEqual([]);
  });
});
