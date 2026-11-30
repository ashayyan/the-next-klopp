import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadLesson, loadSharedInputs } from "../context.ts";
import { formatIssue, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const only = RULES.filter((r) => r.id === "reference-unique");
const dir = (name: string) => `content/_fixtures/invalid/reference-unique/${name}`;

describe("reference-unique", () => {
  it("prints nothing for one lesson marked reference", () => {
    const lessons = [loadLesson(ROOT, dir("first"), true)];
    expect(runRules({ ...shared, lessons }, only).map(formatIssue)).toEqual([]);
  });

  it("prints nothing when no lesson is marked reference", () => {
    const plain = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
    expect(runRules({ ...shared, lessons: [plain] }, only).map(formatIssue)).toEqual([]);
  });

  it("reports each lesson after the first", () => {
    const lessons = [loadLesson(ROOT, dir("second"), true), loadLesson(ROOT, dir("first"), true)];
    const out = runRules({ ...shared, lessons }, only).map(formatIssue);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("“fx-reference-second” is marked reference, but “fx-reference-first”");
  });
});
