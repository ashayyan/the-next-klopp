// The shippable gate beyond the one-line fixtures (05-13 Task 1): a correct record passes, a
// shippable-to-shipped flip keeps it valid, an excerptId with the wrong hash fails, a broken
// record fails, a draft is never gated and every failing case is reported together. Also the
// excerpt-length and whats-new rules in memory.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  isLessonClaimNotRead,
  type LessonSpec,
  type VerificationRecord,
} from "../../../../src/schemas/lesson.ts";
import { excerptSha256 } from "../../../research/lib/excerpt-hash.ts";
import { loadLesson, loadSharedInputs, loadVerification } from "../context.ts";
import { formatIssue, type LessonInput, RULES, runRules, type VerificationFile } from "./index.ts";
import { actorRole, copiesPassage, OPUS, sameActor } from "./shippable.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const DIR = "content/_fixtures/invalid/shippable--unsupported";
const base = loadLesson(ROOT, DIR, true);
const baseFile = loadVerification(ROOT, DIR) as VerificationFile;
const baseRecord = baseFile.record as VerificationRecord;
const supported: VerificationRecord = {
  ...baseRecord,
  claims: baseRecord.claims.map((c) => {
    if (isLessonClaimNotRead(c)) throw new Error("shippable--unsupported must start read");
    return { ...c, verdict: "supported" as const };
  }),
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

describe("app-meta exemption from the roles check (07-15, RESEARCH Pitfall 5)", () => {
  const ROLES_LINE = "has no roles or competencies";
  const rolesLines = (issues: string[]) => issues.filter((i) => i.includes(ROLES_LINE));
  const untagged = { roles: [], competencies: [] };

  it("skips the roles check when every concept is app-meta in the concept map", () => {
    const app = shared.conceptMap.concepts.find((c) => c.id === "how-the-app-works");
    expect(app?.roles).toEqual([]);
    expect(app?.competencies).toEqual([]);
    // The spec changed, so other lines (a stale hash) may appear; the roles line must not.
    expect(rolesLines(run({ concepts: ["how-the-app-works"], ...untagged }, supported))).toEqual(
      [],
    );
  });

  it("keeps the roles check for a football lesson", () => {
    expect(rolesLines(run({ ...untagged }, supported))).toHaveLength(1);
  });

  it("keeps the roles check when one app-meta concept sits next to a football concept", () => {
    const issues = run(
      { concepts: ["how-the-app-works", "scoring-a-goal"], ...untagged },
      supported,
    );
    expect(rolesLines(issues)).toHaveLength(1);
    expect(rolesLines(issues)[0]).toContain(
      "has no roles or competencies. Add roles and competencies, then validate again.",
    );
  });

  it("keeps the roles check for an untagged concept outside Start Here (WR-C-07)", () => {
    const untaggedFootball = shared.conceptMap.concepts.find(
      (c) => c.id === "short-sessions-first",
    );
    expect(untaggedFootball?.roles).toEqual([]);
    expect(untaggedFootball?.track).not.toBe("t00-start-here");
    expect(
      rolesLines(run({ concepts: ["short-sessions-first"], ...untagged }, supported)),
    ).toHaveLength(1);
  });

  it("keeps the roles check for a concept the map does not list", () => {
    expect(rolesLines(run({ concepts: ["no-such-concept"], ...untagged }, supported))).toHaveLength(
      1,
    );
  });
});

describe("actor and model checks (IN-10)", () => {
  it("accepts only an anchored Opus model id", () => {
    expect(OPUS.test("claude-opus-5-5")).toBe(true);
    expect(OPUS.test("Claude-Opus-4-1")).toBe(true);
    for (const model of ["not-opus", "opus-imitation", "claude-sonnet-5-5", "my-claude-opus-5"]) {
      expect(OPUS.test(model), model).toBe(false);
    }
  });

  it("treats two runs of one agent role as the same actor", () => {
    expect(actorRole("gsd-verifier/05-18")).toBe("gsd-verifier");
    expect(actorRole(" Author-2 ")).toBe("author");
    expect(sameActor("author", "author-2")).toBe(true);
    expect(sameActor("gsd-executor/phase-05-fixture", "gsd-executor/other-run")).toBe(true);
    expect(sameActor("gsd-executor/phase-05-fixture", "gsd-verifier/05-18")).toBe(false);
  });
});

describe("excerpt-length", () => {
  const rule = RULES.filter((r) => r.id === "excerpt-length");
  const withExcerpt = (excerpt: string, excerptSha: string) => {
    const claims = supported.claims.map((c) => ({ ...c, excerpt, excerptSha256: excerptSha }));
    const rec = { ...supported, claims };
    const file = { ...baseFile, text: JSON.stringify(rec, null, 2), record: rec };
    const ctx = { ...shared, lessons: [base], verification: new Map([[DIR, file]]) };
    return runRules(ctx, rule).map(formatIssue);
  };

  it("passes a paraphrase of 25 words", () => {
    expect(withExcerpt(Array(25).fill("word").join(" "), "0".repeat(64))).toEqual([]);
  });

  it("allows a verbatim quote from a source whose licence allows derivatives", () => {
    const quote = "Short quote.";
    expect(withExcerpt(quote, excerptSha256(quote))).toEqual([]);
  });

  it("refuses a verbatim quote when the licence does not allow derivatives", () => {
    const quote = "Short quote.";
    const registry = shared.registry.map((e) =>
      e.id === "src-ifab-laws-2026-27"
        ? { ...e, license: { ...e.license, derivative: { value: "no" } } }
        : e,
    );
    const claims = supported.claims.map((c) => ({
      ...c,
      excerpt: quote,
      excerptSha256: excerptSha256(quote),
    }));
    const rec = { ...supported, claims };
    const file = { ...baseFile, text: JSON.stringify(rec, null, 2), record: rec };
    const ctx = { ...shared, registry, lessons: [base], verification: new Map([[DIR, file]]) };
    expect(runRules(ctx, rule).map(formatIssue)).toEqual([
      expect.stringContaining("is the source passage word for word"),
    ]);
  });
});

describe("whats-new", () => {
  const rule = RULES.filter((r) => r.id === "whats-new");
  const shipped: LessonInput = {
    ...base,
    fixture: false,
    spec: { ...(base.spec as LessonSpec), status: "shipped" },
  };
  const feed = (lessonIds: string[][]) => {
    const data = {
      schemaVersion: 1 as const,
      entries: lessonIds.map((ids) => ({
        date: "2026-11-28",
        title: "T",
        summary: "S",
        lessonIds: ids,
      })),
    };
    return { file: "content/whats-new.json", text: JSON.stringify(data, null, 2), data };
  };
  const run = (lessons: LessonInput[], whatsNew: ReturnType<typeof feed> | null) =>
    runRules({ ...shared, lessons, whatsNew }, rule).map(formatIssue);

  it("passes a shipped lesson that an entry lists", () => {
    expect(run([shipped], feed([[], ["fx-invalid-shippable-unsupported"]]))).toEqual([]);
  });

  it("ignores lessons that are not shipped", () => {
    expect(run([base], feed([]))).toEqual([]);
  });

  it("fails a shipped lesson when the feed is absent", () => {
    expect(run([shipped], null)).toHaveLength(1);
  });

  it("reports an unknown id once, however many lessons or entries", () => {
    const other: LessonInput = {
      ...base,
      dir: `${DIR}-b`,
      spec: { ...(base.spec as LessonSpec), id: "fx-b" },
    };
    expect(run([base, other], feed([["fx-nope"], ["fx-nope"]]))).toEqual([
      expect.stringContaining("lists “fx-nope”, which is not a lesson"),
    ]);
  });

  it("fails an entry for a draft or a fixture lesson (WR-09)", () => {
    const draft: LessonInput = {
      ...shipped,
      spec: { ...(base.spec as LessonSpec), status: "draft" },
    };
    expect(run([draft], feed([["fx-invalid-shippable-unsupported"]]))).toEqual([
      expect.stringContaining("which is draft, not shipped"),
    ]);
    const fixture: LessonInput = { ...shipped, fixture: true };
    expect(run([fixture], feed([["fx-invalid-shippable-unsupported"]]))).toEqual([
      expect.stringContaining("which is a fixture lesson"),
    ]);
  });

  it("checks the feed once even when there are no lessons (IN-04)", () => {
    expect(run([], feed([["fx-nope"]]))).toEqual([
      expect.stringContaining("lists “fx-nope”, which is not a lesson"),
    ]);
    expect(
      run([], { file: "content/whats-new.json", text: "{}", data: null } as never),
    ).toHaveLength(1);
  });

  it("fails a feed that breaks the schema", () => {
    expect(
      run([base], { file: "content/whats-new.json", text: "{}", data: null } as never),
    ).toEqual([expect.stringContaining("breaks the What’s new schema")]);
  });
});

describe("copiesPassage (WR-C-04)", () => {
  // Test wording of our own, not source text.
  const passage =
    "An opening line. The plan is to press the ball carrier within two seconds of every turnover in midfield. A closing line.";

  it("finds a run of 8 passage words inside an excerpt with other words around it", () => {
    expect(
      copiesPassage(
        "Coaches say the plan is to press the ball carrier within two seconds, always.",
        passage,
      ),
    ).toBe(true);
  });

  it("ignores case and punctuation", () => {
    expect(copiesPassage("The Plan Is To Press, The Ball Carrier: Within Two!", passage)).toBe(
      true,
    );
  });

  it("does not flag a paraphrase", () => {
    expect(
      copiesPassage("Players close down whoever has the ball quickly after losing it.", passage),
    ).toBe(false);
  });
});
