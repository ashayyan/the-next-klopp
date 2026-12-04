// The lock-in-count rule (D-12, LRN-01): a lesson that is review, shippable or shipped asks 2 to 4
// distinct lock-in questions. Also the conformance case: every walked fixture lesson has a real
// lock-in stage, so the Lesson Loop the walker proves is the whole loop (Success Criterion 1).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lockInQuestions } from "../../../../src/content/lockIn.ts";
import type { LessonSpec } from "../../../../src/schemas/lesson.ts";
import { loadSharedInputs } from "../context.ts";
import { formatIssue, type LessonInput, runRules } from "./index.ts";
import { lockInRules } from "./lock-in.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");

const choice = (id: string) => ({
  id,
  type: "choice" as const,
  question: "Which?",
  options: [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ],
  answer: "a",
  explanation: "Because.",
});

/** A spec whose steps ask the named quiz items: lock-in steps first, then do-stage steps. */
function spec(lockIn: string[], doStage: string[] = [], status: LessonSpec["status"] = "review") {
  const step = (id: string, stage: LessonSpec["steps"][number]["stage"], itemId: string) => ({
    id,
    stage,
    interaction: { id: "quiz-choice", props: { itemId } },
    dataRefs: [],
  });
  return {
    id: "fx-synthetic",
    status,
    steps: [
      ...doStage.map((q) => step(`do-${q}`, "do", q)),
      ...lockIn.map((q) => step(`lock-in-${q}`, "lock-in", q)),
    ],
    quiz: [...new Set([...lockIn, ...doStage])].map(choice),
  } as unknown as LessonSpec;
}

function lines(s: LessonSpec): string[] {
  const specText = '{\n  "id": "fx-synthetic",\n  "quiz": [\n  ]\n}\n';
  const lesson = { spec: s, specText, specPath: "x/lesson.json" } as unknown as LessonInput;
  const ctx = { ...loadSharedInputs(ROOT), lessons: [lesson] };
  return runRules(ctx, lockInRules).map(formatIssue);
}

describe("lockInQuestions", () => {
  it("returns the distinct items asked by lock-in steps and ignores the do stage", () => {
    expect(lockInQuestions(spec(["q-a", "q-b", "q-a"], ["q-c"]))).toEqual(["q-a", "q-b"]);
  });

  it("counts pitch interactions that name an item", () => {
    const s = spec(["q-a"]);
    s.steps.push({
      id: "lock-in-tap",
      stage: "lock-in",
      interaction: { id: "tap-pitch", props: { itemId: "q-t" } },
      dataRefs: [],
    });
    s.quiz.push({
      id: "q-t",
      type: "tap-pitch",
      question: "Tap.",
      answer: { kind: "point", x: 1, y: 1 },
      explanation: "Here.",
    });
    expect(lockInQuestions(s)).toEqual(["q-a", "q-t"]);
  });

  it("ignores a step that names an item missing from quiz[]", () => {
    const s = spec(["q-a"]);
    s.quiz = [];
    expect(lockInQuestions(s)).toEqual([]);
  });
});

describe("lock-in-count", () => {
  const message = (n: number) =>
    `x/lesson.json:3 lock-in-count: Lesson “fx-synthetic” has ${n} lock-in questions; it needs 2 to 4. Add or remove quiz items.`;

  it("prints the UI-SPEC line at the quiz key for one question in a review lesson", () => {
    expect(lines(spec(["q-a"]))).toEqual([message(1)]);
  });

  it("does not count a do-stage item as a lock-in question", () => {
    expect(lines(spec(["q-a"], ["q-b"]))).toEqual([message(1)]);
  });

  it("prints nothing for a draft with one question", () => {
    expect(lines(spec(["q-a"], [], "draft"))).toEqual([]);
  });

  it("prints the count for a shippable lesson with five", () => {
    expect(lines(spec(["q-1", "q-2", "q-3", "q-4", "q-5"], [], "shippable"))).toEqual([message(5)]);
  });

  it("accepts 2, 3 and 4 in every ready status", () => {
    for (const status of ["review", "shippable", "shipped"] as const) {
      for (const items of [
        ["a", "b"],
        ["a", "b", "c"],
        ["a", "b", "c", "d"],
      ]) {
        expect(lines(spec(items, [], status))).toEqual([]);
      }
    }
  });
});

describe("walker fixture lessons", () => {
  const dir = join(ROOT, "content", "_fixtures");
  const folders = readdirSync(dir, { withFileTypes: true })
    // A folder is a lesson fixture when it holds lesson.json (content/_fixtures/watch-gym holds missions).
    .filter((d) => d.isDirectory() && existsSync(join(dir, d.name, "lesson.json")))
    .map((d) => d.name)
    .sort();

  it("finds the fixture lessons", () => {
    expect(folders.length).toBeGreaterThanOrEqual(2);
  });

  it.each(folders)("%s asks 2 to 4 lock-in questions", (folder) => {
    const lesson = JSON.parse(readFileSync(join(dir, folder, "lesson.json"), "utf8")) as LessonSpec;
    const n = lockInQuestions(lesson).length;
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(4);
  });
});
