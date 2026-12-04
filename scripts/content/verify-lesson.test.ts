// The verifier helper CLI (05-13 Task 2), spawned on a temp tree: the worksheet lists every claim
// and the current hash; --record writes a schema-valid record with hashed passages and no passage
// text, which the shippable gate accepts; it refuses self-verification, a different claim set, a
// non-Opus verifier for rules, an over-long excerpt, a verbatim quote the licence forbids and an
// excerptId whose hash differs. Exit 0 ok, 1 refused, 2 bad arguments.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { verificationSchema } from "../../src/schemas/lesson.ts";
import { loadContext } from "../lib/content/context.ts";
import { contentSha256 } from "../lib/content/hash.ts";
import { formatIssue, RULES, runRules } from "../lib/content/rules/index.ts";
import { excerptSha256 } from "../research/lib/excerpt-hash.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const CLI = join(ROOT, "scripts", "content", "verify-lesson.ts");
const IFAB = "src-ifab-laws-2026-27";
const FACT_LESSON = "fx-invalid-shippable-unsupported";
const RULE_LESSON = "fx-invalid-shippable-model";
const AUTHOR = "gsd-executor/phase-05-fixture";
// Test wording of our own, not source text.
const PASSAGE = "Test passage: the  ball is wholly past the line\nbetween the posts.";

let tmp = "";

function writeRegistry(derivative: string, access?: string) {
  const registry = JSON.parse(readFileSync(join(ROOT, "research", "SOURCE_REGISTRY.json"), "utf8"));
  const entry = registry.find((e: { id: string }) => e.id === IFAB);
  entry.license.derivative.value = derivative;
  if (access !== undefined) entry.license.automated_access.value = access;
  writeFileSync(join(tmp, "research", "SOURCE_REGISTRY.json"), JSON.stringify([entry]), "utf8");
}

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), "tnk-verify-"));
  mkdirSync(join(tmp, "research"), { recursive: true });
  writeRegistry("conditional");
  for (const [from, to] of [
    ["shippable--unsupported", "fx-fact"],
    ["shippable--model", "fx-rule"],
  ]) {
    const dest = join(tmp, "content", "_fixtures", to as string);
    mkdirSync(dest, { recursive: true });
    for (const f of ["lesson.json", "lesson.mdx"]) {
      cpSync(join(ROOT, "content", "_fixtures", "invalid", from as string, f), join(dest, f));
    }
  }
});

afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

function cli(...args: string[]) {
  const r = spawnSync(process.execPath, [CLI, ...args, "--root", tmp], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return { code: r.status, out: r.stdout, err: r.stderr };
}

function verdicts(claimIds: string[], patch: Record<string, unknown> = {}): string {
  const file = join(tmp, "test-results", "verdicts.json");
  mkdirSync(join(tmp, "test-results"), { recursive: true });
  const list = claimIds.map((claimId) => ({
    claimId,
    sourceId: IFAB,
    url: "https://downloads.theifab.com/downloads/laws-of-the-game-202627-single-pages?l=en",
    fetchedAt: "2026-11-28T10:00:00Z",
    passage: PASSAGE,
    excerpt: "The whole ball must be past the goal line between the posts.",
    verdict: "supported",
    ...patch,
  }));
  writeFileSync(file, JSON.stringify(list), "utf8");
  return file;
}

const recordPath = (dir: string) => join(tmp, "content", "_fixtures", dir, "verification.json");

function record(lesson: string, file: string, verifier: string, model: string, ...extra: string[]) {
  return cli(
    "--record",
    lesson,
    "--verdicts",
    file,
    "--verifier",
    verifier,
    "--model",
    model,
    ...extra,
  );
}

describe("verify-lesson --worksheet", () => {
  it("lists every claim with its sources, registry url and excerpt ids, plus the hash", () => {
    const r = cli("--worksheet", FACT_LESSON);
    expect(r.code).toBe(0);
    const file = join(tmp, "test-results", "verify", `${FACT_LESSON}.worksheet.json`);
    const sheet = JSON.parse(readFileSync(file, "utf8"));
    const dir = join(tmp, "content", "_fixtures", "fx-fact");
    const spec = JSON.parse(readFileSync(join(dir, "lesson.json"), "utf8"));
    expect(sheet.contentSha256).toBe(
      contentSha256(spec, readFileSync(join(dir, "lesson.mdx"), "utf8")),
    );
    expect(sheet.author).toBe(AUTHOR);
    expect(sheet.claims).toHaveLength(1);
    const [claim] = sheet.claims;
    expect(claim).toMatchObject({
      claimId: "do-the-check/fact-1",
      component: "Fact",
      stepId: "do-the-check",
      text: "the whole ball crosses the goal line",
      sourceIds: [IFAB],
    });
    expect(claim.sources[0].url).toMatch(/^https:\/\/downloads\.theifab\.com\//);
    expect(claim.sources[0].excerptIds).toContain("goal-scored");
    expect(sheet.verdictsTemplate[0]).toMatchObject({
      claimId: "do-the-check/fact-1",
      sourceId: IFAB,
    });
  });

  it("exits 2 for an unknown lesson or a bad flag", () => {
    expect(cli("--worksheet", "fx-no-such-lesson").code).toBe(2);
    expect(cli("--nope").code).toBe(2);
    expect(cli("--record", FACT_LESSON).code).toBe(2);
  });
});

describe("verify-lesson --record", () => {
  it("writes a schema-valid record with hashed passages and no passage text", () => {
    const r = record(
      FACT_LESSON,
      verdicts(["do-the-check/fact-1"]),
      "gsd-verifier/test",
      "claude-sonnet-5-5",
    );
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    const text = readFileSync(recordPath("fx-fact"), "utf8");
    expect(text).not.toContain("passage");
    expect(text).not.toContain("wholly past");
    const rec = verificationSchema.parse(JSON.parse(text));
    expect(rec).toMatchObject({
      lessonId: FACT_LESSON,
      lessonVersion: 1,
      author: AUTHOR,
      verifier: "gsd-verifier/test",
      verifierModel: "claude-sonnet-5-5",
      verifiedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/),
    });
    expect(rec.claims.map((c) => c.claimId)).toEqual(["do-the-check/fact-1"]);
    const first = rec.claims[0] as { excerptSha256?: string; fetchedAt?: string } | undefined;
    expect(first?.excerptSha256).toBe(excerptSha256(PASSAGE));
    expect(first?.fetchedAt).toBe("2026-11-28T10:00:00Z");

    // The gate accepts the record once the lesson is shippable (it already is).
    const ctx = loadContext(tmp);
    const gate = RULES.filter((x) => x.id === "shippable" || x.id === "excerpt-length");
    expect(
      runRules(ctx, gate)
        .filter((i) => i.file.includes("fx-fact/"))
        .map(formatIssue),
    ).toEqual([]);
  });

  it("refuses when the verifier is the lesson author", () => {
    const r = record(FACT_LESSON, verdicts(["do-the-check/fact-1"]), AUTHOR, "claude-opus-5-5");
    expect(r.code).toBe(1);
    expect(r.err).toContain("author");
    expect(existsSync(recordPath("fx-fact"))).toBe(false);
  });

  it("refuses when the verdicts' claim set differs from the lesson's", () => {
    const r = record(
      FACT_LESSON,
      verdicts(["do-the-check/fact-2"]),
      "gsd-verifier/test",
      "claude-opus-5-5",
    );
    expect(r.code).toBe(1);
    expect(r.err).toContain("do-the-check/fact-1");
    expect(r.err).toContain("do-the-check/fact-2");
    expect(existsSync(recordPath("fx-fact"))).toBe(false);
  });

  it("refuses a rule lesson verified by a model other than Opus", () => {
    const file = verdicts(["do-the-check/rule-1"]);
    expect(record(RULE_LESSON, file, "gsd-verifier/test", "claude-sonnet-5-5").code).toBe(1);
    expect(existsSync(recordPath("fx-rule"))).toBe(false);
    expect(record(RULE_LESSON, file, "gsd-verifier/test", "claude-opus-5-5").code).toBe(0);
  });

  it("refuses a verdict whose URL is not the registry URL of the claim's source", () => {
    const file = verdicts(["do-the-check/fact-1"], { url: "https://example.org/elsewhere" });
    const r = record(FACT_LESSON, file, "gsd-verifier/test", "claude-opus-5-5");
    expect(r.code).toBe(1);
    expect(r.err).toContain("not the registry URL");
    expect(existsSync(recordPath("fx-fact"))).toBe(false);
  });

  it("refuses a contested verdict on a claim that is not a Contested side", () => {
    const file = verdicts(["do-the-check/fact-1"], { verdict: "contested" });
    const r = record(FACT_LESSON, file, "gsd-verifier/test", "claude-opus-5-5");
    expect(r.code).toBe(1);
    expect(r.err).toContain("as contested");
  });

  it("refuses an excerpt over 25 words", () => {
    const excerpt = Array.from({ length: 26 }, () => "word").join(" ");
    const r = record(
      FACT_LESSON,
      verdicts(["do-the-check/fact-1"], { excerpt }),
      "gsd-verifier/test",
      "claude-opus-5-5",
    );
    expect(r.code).toBe(1);
    expect(r.err).toContain("26 words");
  });

  it("allows a verbatim excerpt only when the licence allows derivatives", () => {
    const file = verdicts(["do-the-check/fact-1"], { excerpt: PASSAGE });
    writeRegistry("no");
    expect(record(FACT_LESSON, file, "gsd-verifier/test", "claude-opus-5-5").code).toBe(1);
    writeRegistry("yes");
    expect(record(FACT_LESSON, file, "gsd-verifier/test", "claude-opus-5-5").code).toBe(0);
  });

  it("refuses an excerptId whose registry hash differs from the passage hash", () => {
    const file = verdicts(["do-the-check/fact-1"], { excerptId: "goal-scored" });
    const r = record(FACT_LESSON, file, "gsd-verifier/test", "claude-opus-5-5");
    expect(r.code).toBe(1);
    expect(r.err).toContain("goal-scored");
  });

  it("exits 2 for a verdicts file that breaks its shape", () => {
    const file = verdicts(["do-the-check/fact-1"], { verdict: "maybe" });
    expect(record(FACT_LESSON, file, "gsd-verifier/test", "claude-opus-5-5").code).toBe(2);
  });
});

describe("verify-lesson --manual-check and not-read (ADR 0017 parity)", () => {
  const CLAIM = "do-the-check/fact-1";
  const WHO = "gsd-verifier/test";
  const OPUS_MODEL = "claude-opus-5-5";
  const URL_OF_IFAB =
    "https://downloads.theifab.com/downloads/laws-of-the-game-202627-single-pages?l=en";

  /** A verdicts file holding one not-read entry for the claim. */
  function notRead(extra: Record<string, unknown> = {}): string {
    const file = join(tmp, "test-results", "verdicts.json");
    mkdirSync(join(tmp, "test-results"), { recursive: true });
    writeFileSync(
      file,
      JSON.stringify([
        { claimId: CLAIM, sourceId: IFAB, url: URL_OF_IFAB, read: "not-read", ...extra },
      ]),
      "utf8",
    );
    return file;
  }

  it("records read: manual-check for a claim on a source named in --manual-check", () => {
    writeRegistry("conditional", "no");
    const r = record(FACT_LESSON, verdicts([CLAIM]), WHO, OPUS_MODEL, "--manual-check", IFAB);
    expect(r.code).toBe(0);
    const rec = verificationSchema.parse(JSON.parse(readFileSync(recordPath("fx-fact"), "utf8")));
    expect(rec.claims[0]).toMatchObject({ claimId: CLAIM, read: "manual-check" });
  });

  it("records read: automated-fetch for a source that allows it", () => {
    const r = record(FACT_LESSON, verdicts([CLAIM]), WHO, OPUS_MODEL);
    expect(r.code).toBe(0);
    const rec = JSON.parse(readFileSync(recordPath("fx-fact"), "utf8"));
    expect(rec.claims[0]).toMatchObject({ read: "automated-fetch" });
  });

  it("refuses a source whose terms forbid automated access when --manual-check is missing", () => {
    writeRegistry("conditional", "no");
    const r = record(FACT_LESSON, verdicts([CLAIM]), WHO, OPUS_MODEL);
    expect(r.code).toBe(1);
    expect(r.err).toContain("forbids automated access");
    expect(r.err).toContain(`--manual-check ${IFAB}`);
    expect(existsSync(recordPath("fx-fact"))).toBe(false);
  });

  it("refuses --manual-check that names a source no read verdict cites", () => {
    const r = record(
      FACT_LESSON,
      verdicts([CLAIM]),
      WHO,
      OPUS_MODEL,
      "--manual-check",
      "src-nowhere",
    );
    expect(r.code).toBe(1);
    expect(r.err).toContain("--manual-check names “src-nowhere”, but no read verdict cites it.");
    expect(existsSync(recordPath("fx-fact"))).toBe(false);
  });

  it("accepts a not-read entry and records it as unsupported with no fetch time", () => {
    const r = record(FACT_LESSON, notRead(), WHO, OPUS_MODEL);
    expect(r.code).toBe(0);
    const rec = verificationSchema.parse(JSON.parse(readFileSync(recordPath("fx-fact"), "utf8")));
    expect(rec.claims[0]).toEqual({
      claimId: CLAIM,
      sourceId: IFAB,
      url: URL_OF_IFAB,
      read: "not-read",
      verdict: "unsupported",
    });
    // The shippable gate keeps the lesson from shipping on it.
    const gate = RULES.filter((x) => x.id === "shippable");
    const issues = runRules(loadContext(tmp), gate).map(formatIssue);
    expect(issues.some((l) => l.includes("has an unsupported claim"))).toBe(true);
  });

  it("refuses a not-read entry on a source that --manual-check says a person read", () => {
    const r = record(FACT_LESSON, notRead(), WHO, OPUS_MODEL, "--manual-check", IFAB);
    expect(r.code).toBe(1);
    expect(r.err).toContain("is marked not-read, but --manual-check says a person read");
  });

  it("exits 2 for a not-read entry that carries read-only fields", () => {
    const file = notRead({ passage: PASSAGE });
    expect(record(FACT_LESSON, file, WHO, OPUS_MODEL).code).toBe(2);
  });
});
