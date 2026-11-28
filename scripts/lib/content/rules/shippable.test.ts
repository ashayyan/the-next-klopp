// The shippable gate beyond the one-line fixtures (05-13 Task 1): a correct record passes, a
// shippable-to-shipped flip keeps it valid, an excerptId with the wrong hash fails, a broken
// record fails, a draft is never gated and every failing case is reported together.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LessonSpec, VerificationRecord } from "../../../../src/schemas/lesson.ts";
import { loadLesson, loadSharedInputs, loadVerification } from "../context.ts";
import { formatIssue, type LessonInput, RULES, runRules, type VerificationFile } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const DIR = "content/_fixtures/invalid/shippable--unsupported";
const base = loadLesson(ROOT, DIR, true);
const baseFile = loadVerification(ROOT, DIR) as VerificationFile;
const baseRecord = baseFile.record as VerificationRecord;
const supported: VerificationRecord = {
  ...baseRecord,
  claims: baseRecord.claims.map((c) => ({ ...c, verdict: "supported" as const })),
};
const gate = RULES.filter((r) => r.id === "shippable");

function run(spec: Partial<LessonSpec>, record: VerificationRecord | null | "broken"): string[] {
  const lesson: LessonInput = { ...base, spec: { ...(base.spec as LessonSpec), ...spec } };
  const file: VerificationFile | null =
    record === null
      ? null
      : record === "broken"
        ? { ...baseFile, record: null }
        : { ...baseFile, text: JSON.stringify(record, null, 2), record };
  const verification = new Map([[DIR, file]]);
  return runRules({ ...shared, lessons: [lesson], verification }, gate).map(formatIssue);
}

describe("shippable gate", () => {
  it("passes a fresh, complete, independent record", () => {
    expect(run({}, supported)).toEqual([]);
  });

  it("keeps the record valid when the lesson flips to shipped", () => {
    expect(run({ status: "shipped", shippedAt: "2026-11-28" }, supported)).toEqual([]);
  });

  it("never gates a draft or a lesson in review", () => {
    expect(run({ status: "draft", roles: [] }, null)).toEqual([]);
    expect(run({ status: "review" }, null)).toEqual([]);
  });

  it("treats the author check without regard to case or outer spaces", () => {
    const issues = run({}, { ...supported, verifier: " GSD-Executor/phase-05-fixture " });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain("was verified by its own author");
  });

  it("fails an excerptId whose hash differs from the registry excerpt", () => {
    const claims = supported.claims.map((c) => ({ ...c, excerptSha256: "0".repeat(64) }));
    const issues = run({}, { ...supported, claims });
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain(
      "has an excerpt for “do-the-check/fact-1” that does not match registry excerpt “goal-scored”. Re-verify, then validate again.",
    );
  });

  it("fails an excerptId the registry does not have", () => {
    const claims = supported.claims.map((c) => ({ ...c, excerptId: "no-such-excerpt" }));
    expect(run({}, { ...supported, claims })[0]).toContain(
      "does not match registry excerpt “no-such-excerpt”",
    );
  });

  it("fails a verification.json that breaks the record schema", () => {
    expect(run({}, "broken")).toEqual([
      `${DIR}/verification.json:1 shippable: Lesson “fx-invalid-shippable-unsupported” is marked shippable but its verification.json is not a valid record. Run the verifier sub-agent, then validate again.`,
    ]);
  });

  it("reports every failing case, not only the first", () => {
    const issues = run(
      { roles: [] },
      { ...baseRecord, verifier: baseRecord.author, contentSha256: "0".repeat(64) },
    );
    expect(issues.map((i) => i.replace(/^.*? but /, ""))).toEqual([
      "changed after it was verified. Re-verify, then validate again.",
      "has no roles or competencies. Add roles and competencies, then validate again.",
      "was verified by its own author. Run the verifier sub-agent, then validate again.",
      "has an unsupported claim “do-the-check/fact-1”. Fix the claim, then validate again.",
    ]);
  });
});
