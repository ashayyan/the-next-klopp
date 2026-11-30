// The PFSA course list rules (ADR 0020) beyond the one-line fixtures, on the pattern of
// placement.test.ts: the base is the committed content/pfsa/pfsa.json, each row clones it, breaks it
// in exactly one way, runs only the two PFSA rules and asserts the printed lines. The PFSA page
// forbids robots, so a shipped list passes only with a record that says a person read the page.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Pfsa } from "../../../../src/schemas/pfsa.ts";
import { excerptSha256 } from "../../../research/lib/excerpt-hash.ts";
import { PFSA_CLAIM_ID, pfsaClaims } from "../contentClaims.ts";
import { contentFileSha256 } from "../contentHash.ts";
import { loadSharedInputs, PFSA_PATH, parsePfsa } from "../context.ts";
import { formatIssue, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const FILE = PFSA_PATH;
const RECORD_FILE = "content/pfsa/verification.json";
const shared = loadSharedInputs(ROOT);
const base: Pfsa = JSON.parse(readFileSync(join(ROOT, ...FILE.split("/")), "utf8"));
const PFSA_RULES = RULES.filter((r) => r.id.startsWith("pfsa-"));
const SOURCE = "src-pfsa-course-list";

// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Doc = Record<string, any>;

const lineOf = (text: string, needle: string) =>
  text.split("\n").findIndex((l) => l.includes(JSON.stringify(needle))) + 1;

interface Options {
  /** Default `draft`, so a row proves its own case and not the shipped gate. */
  status?: "draft" | "shipped";
  edit?: (d: Doc) => void;
  rawText?: (text: string) => string;
  /** A verification record built from the (edited) copy; `undefined` means no verification.json. */
  record?: (d: Doc) => unknown;
}

function run(options: Options = {}) {
  const d = structuredClone(base) as unknown as Doc;
  d.status = options.status ?? "draft";
  options.edit?.(d);
  const text = options.rawText?.(JSON.stringify(d, null, 2)) ?? JSON.stringify(d, null, 2);
  const recordValue = options.record?.(d);
  const recordText =
    recordValue === undefined
      ? null
      : typeof recordValue === "string"
        ? recordValue
        : JSON.stringify(recordValue, null, 2);
  const pfsa = parsePfsa(
    FILE,
    text,
    recordText === null ? null : { file: RECORD_FILE, text: recordText },
  );
  const lines = runRules({ ...shared, lessons: [], pfsa }, PFSA_RULES).map(formatIssue);
  return { lines, text, recordText };
}

/** A valid record for the (edited) copy: the page read by hand, as --manual-check records it. */
function goodRecord(d: Doc, over: Doc = {}) {
  const data = d as unknown as Pfsa;
  const source = shared.registry.find((r) => r.id === SOURCE);
  return {
    file: FILE,
    contentSha256: contentFileSha256("pfsa", data),
    author: d.author,
    verifier: "gsd-verifier/07-22",
    verifierModel: "claude-opus-5-5",
    verifiedAt: "2026-11-29T12:00:00Z",
    claims: pfsaClaims(data).map((c) => ({
      claimId: c.claimId,
      sourceId: c.sourceIds[0],
      url: source?.url,
      read: "manual-check",
      fetchedAt: "2026-11-29T10:00:00Z",
      excerptSha256: "a".repeat(64),
      excerpt: "The page lists these Level 2 and Level 3 course names.",
      verdict: "supported",
    })),
    ...over,
  };
}

describe("the committed PFSA list", () => {
  it("is valid, has one claim and prints nothing as a draft", () => {
    expect(run().lines).toEqual([]);
    expect(pfsaClaims(base).map((c) => c.claimId)).toEqual([PFSA_CLAIM_ID]);
    expect(base.source).toBe(SOURCE);
  });

  it("stays a draft until its own record passes (ADR 0020)", () => {
    expect(base.status).toBe("draft");
  });
});

describe("pfsa-items", () => {
  it("wants a source the registry holds", () => {
    const r = run({
      edit: (d) => {
        d.source = "src-no-such-pfsa";
      },
    });
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "source")} pfsa-items: The PFSA course list cites “src-no-such-pfsa”, which is not in research/SOURCE_REGISTRY.json. Add it to the registry first.`,
    ]);
  });

  it("reports a file that breaks the schema, or is not JSON, once", () => {
    const empty = run({
      edit: (d) => {
        d.courses = [];
      },
    });
    expect(empty.lines).toHaveLength(1);
    expect(empty.lines[0]).toMatch(
      new RegExp(
        `^${FILE}:1 pfsa-items: ${FILE} does not match schemas/pfsa.schema.json: courses: .+ Fix the file, then validate again.$`,
      ),
    );
    const broken = run({ rawText: () => "{ not json" });
    expect(broken.lines).toEqual([
      `${FILE}:1 pfsa-items: ${FILE} does not match schemas/pfsa.schema.json: it is not valid JSON. Fix the file, then validate again.`,
    ]);
  });

  it("prints nothing when the file is absent", () => {
    expect(runRules({ ...shared, lessons: [], pfsa: null }, PFSA_RULES)).toEqual([]);
  });
});

describe("pfsa-verified", () => {
  const shipped = (over: Options = {}): Options => ({ status: "shipped", ...over });
  const withRecord = (edit?: (r: Doc, d: Doc) => void) =>
    run(
      shipped({
        record: (d) => {
          const record = goodRecord(d);
          edit?.(record, d);
          return record;
        },
      }),
    );
  const problem = (text: string) =>
    `The PFSA course list is marked shipped but ${text}. Run the PFSA verifier, then validate again.`;
  const at = (r: { recordText: string | null }, needle: string) =>
    lineOf(r.recordText as string, needle);

  it("accepts a shipped list with a current hand-checked record, and a status flip", () => {
    expect(withRecord().lines).toEqual([]);
    const recordOfDraft = goodRecord({ ...structuredClone(base), status: "draft" } as Doc);
    expect(run(shipped({ record: () => recordOfDraft })).lines).toEqual([]);
  });

  it("wants a verification.json and a valid record", () => {
    const none = run(shipped());
    expect(none.lines).toEqual([
      `${FILE}:${lineOf(none.text, "status")} pfsa-verified: ${problem("has no verification.json")}`,
    ]);
    expect(run(shipped({ record: () => "{}" })).lines).toEqual([
      `${RECORD_FILE}:1 pfsa-verified: ${problem("its verification.json is not a valid record")}`,
    ]);
  });

  it("refuses a record dated in the future", () => {
    const r = withRecord((rec) => {
      rec.verifiedAt = "2099-01-01T00:00:00Z";
    });
    expect(r.lines).toEqual([
      `${RECORD_FILE}:${at(r, "verifiedAt")} pfsa-verified: ${problem("verification.json is dated in the future")}`,
    ]);
  });

  it("refuses a record by the list's own author, a stale hash, another file and a model other than Opus", () => {
    const own = withRecord((rec) => {
      rec.verifier = "gsd-executor/07-02";
    });
    expect(own.lines).toEqual([
      `${RECORD_FILE}:${at(own, "verifier")} pfsa-verified: ${problem("was verified by its own author")}`,
    ]);
    const stale = withRecord((rec) => {
      rec.contentSha256 = "0".repeat(64);
    });
    expect(stale.lines).toEqual([
      `${FILE}:${lineOf(stale.text, "status")} pfsa-verified: ${problem("changed after it was verified")}`,
    ]);
    const file = withRecord((rec) => {
      rec.file = "content/placement/placement.json";
    });
    expect(file.lines).toEqual([
      `${RECORD_FILE}:${at(file, "file")} pfsa-verified: ${problem("its verification.json is for “content/placement/placement.json”")}`,
    ]);
    const model = withRecord((rec) => {
      rec.verifierModel = "claude-sonnet-5-5";
    });
    expect(model.lines).toEqual([
      `${RECORD_FILE}:${at(model, "verifierModel")} pfsa-verified: ${problem("was not verified by Opus")}`,
    ]);
  });

  it("stales the record when a course name changes", () => {
    const record = goodRecord(structuredClone(base) as unknown as Doc);
    const r = run(
      shipped({
        edit: (d) => {
          d.courses[0].name = "Level 2 Something Else";
        },
        record: () => record,
      }),
    );
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "status")} pfsa-verified: ${problem("changed after it was verified")}`,
    ]);
  });

  it("wants the one claim pfsa/courses, supported, and no other", () => {
    const missing = withRecord((rec) => {
      rec.claims = [];
    });
    expect(missing.lines).toEqual([
      `${FILE}:${lineOf(missing.text, "courses")} pfsa-verified: ${problem("has an unverified claim “pfsa/courses”")}`,
    ]);
    const unsupported = withRecord((rec) => {
      rec.claims[0].verdict = "unsupported";
    });
    expect(unsupported.lines).toEqual([
      `${RECORD_FILE}:${at(unsupported, PFSA_CLAIM_ID)} pfsa-verified: ${problem("has an unsupported claim “pfsa/courses”")}`,
    ]);
    const extra = withRecord((rec) => {
      rec.claims.push({ ...rec.claims[0], claimId: "xg-measures" });
    });
    expect(extra.lines).toEqual([
      `${RECORD_FILE}:${at(extra, "xg-measures")} pfsa-verified: ${problem("has a stale claim “xg-measures” in verification.json")}`,
    ]);
  });

  it("binds the claim to the list's own source and its registry URL", () => {
    const url = withRecord((rec) => {
      rec.claims[0].url = "https://example.org/x";
    });
    expect(url.lines).toEqual([
      `${RECORD_FILE}:${at(url, PFSA_CLAIM_ID)} pfsa-verified: ${problem(
        `records URL “https://example.org/x” for “pfsa/courses”, not the registry URL of “${SOURCE}”`,
      )}`,
    ]);
  });

  it("applies the excerpt rules: 25 words, and no quote from a page whose terms forbid copying", () => {
    const long = withRecord((rec) => {
      rec.claims[0].excerpt = Array.from({ length: 26 }, (_, i) => `w${i}`).join(" ");
    });
    expect(long.lines).toHaveLength(1);
    expect(long.lines[0]).toContain("pfsa-verified: The excerpt for “pfsa/courses” has 26 words");
    const quote = "The Level 2 courses of the course list.";
    const lifted = withRecord((rec) => {
      rec.claims[0].excerpt = quote;
      rec.claims[0].excerptSha256 = excerptSha256(quote);
    });
    expect(lifted.lines).toHaveLength(1);
    expect(lifted.lines[0]).toContain("word for word");
  });

  it("refuses the claim unless a person read the page (its terms forbid robots)", () => {
    for (const edit of [
      (c: Doc) => {
        delete c.read;
      },
      (c: Doc) => {
        c.read = "automated-fetch";
      },
    ]) {
      const r = withRecord((rec) => edit(rec.claims[0]));
      expect(r.lines).toEqual([
        `${RECORD_FILE}:${at(r, PFSA_CLAIM_ID)} pfsa-verified: ${problem(
          `has a claim “pfsa/courses” recorded as an automated fetch of “${SOURCE}”, whose terms forbid automated access; a person must read it in a browser and the verifier must record it with --manual-check`,
        )}`,
      ]);
    }
  });

  it("fails the old suspect pfsa/courses entry, which does not say a person read the page", () => {
    // The shape of the entry the placement record carried before 07-09 re-recorded it (commit
    // 481aab5): a supported claim with a fetch time and no `read`. Kept inline so the guard stays tested.
    const suspect: Doc = {
      sourceId: SOURCE,
      url: "https://thepfsa.co.uk/football-scouting-courses/",
      fetchedAt: "2026-11-29T21:58:09Z",
      excerptSha256: "7857cf553bc3801188b2cc6da957e2b6d02044fb17cb67d961831e566050f8a3",
      excerpt:
        "All eight course names in the file appear on the PFSA scouting courses page as Level 2, Level 3 or women’s-football course titles.",
      verdict: "supported",
      claimId: PFSA_CLAIM_ID,
    };
    const r = withRecord((rec) => {
      rec.claims = [suspect];
    });
    expect(
      r.lines.some((l) => l.includes(PFSA_CLAIM_ID) && l.includes("forbid automated access")),
    ).toBe(true);
  });

  it("keeps a list nobody has read from shipping, with no made-up fetch time", () => {
    const r = withRecord((rec) => {
      rec.claims = [
        {
          claimId: PFSA_CLAIM_ID,
          sourceId: SOURCE,
          url: rec.claims[0].url,
          read: "not-read",
          verdict: "unsupported",
        },
      ];
    });
    expect(r.lines).toEqual([
      `${RECORD_FILE}:${at(r, PFSA_CLAIM_ID)} pfsa-verified: ${problem(
        `has a claim “pfsa/courses” that no verifier has read; a person must check “${SOURCE}” by hand`,
      )}`,
    ]);
  });

  it("only gates a shipped list", () => {
    expect(run({ status: "draft", record: () => "{}" }).lines).toEqual([]);
  });
});
