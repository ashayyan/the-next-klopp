// The placement rules beyond the one-line fixtures (07-02 Task 3), on the pattern of
// shippable.test.ts: the base is the `placement-verified` fixture's placement.json (a full, valid
// 24-item file), each row clones it, breaks it in exactly one way, runs only the three placement
// rules and asserts the printed lines in the 07-UI-SPEC terminal wording. Every row also asserts
// that no line comes from another placement rule. The PFSA course list has its own file and rules
// since ADR 0020 (pfsa.test.ts); the cases here prove the placement record no longer carries it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Placement } from "../../../../src/schemas/placement.ts";
import { excerptSha256 } from "../../../research/lib/excerpt-hash.ts";
import { placementClaims } from "../contentClaims.ts";
import { contentFileSha256 } from "../contentHash.ts";
import { INVALID_FIXTURES_DIR, loadSharedInputs, parsePlacement } from "../context.ts";
import { formatIssue, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const FILE = "content/placement/placement.json";
const RECORD_FILE = "content/placement/verification.json";
const shared = loadSharedInputs(ROOT);
const base: Placement = JSON.parse(
  readFileSync(join(ROOT, INVALID_FIXTURES_DIR, "placement-verified", "placement.json"), "utf8"),
);
const PLACEMENT_RULES = RULES.filter((r) => r.id.startsWith("placement-"));

// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Doc = Record<string, any>;
// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Item = Record<string, any>;
const items = (d: Doc): Item[] => d.parts.flatMap((p: Doc) => p.items);
const item = (d: Doc, id: string): Item => {
  const hit = items(d).find((i) => i.id === id);
  if (hit === undefined) throw new Error(`no item ${id}`);
  return hit;
};
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");

/** The first line of `text` that holds the quoted needle, as the rules' lineIn finds it. */
const lineOf = (text: string, needle: string) =>
  text.split("\n").findIndex((l) => l.includes(JSON.stringify(needle))) + 1;

interface Options {
  /** Default `draft`, so a row proves its own case and not the shipped gate. */
  status?: "draft" | "shipped";
  /** Edits the parsed copy before it is serialised. */
  edit?: (d: Doc) => void;
  /** Replaces the serialised file text. */
  rawText?: (text: string) => string;
  /** A verification record built from the (edited) copy; `undefined` means no verification.json. */
  record?: (d: Doc, text: string) => unknown;
  /** Edits the shared concept map. */
  conceptMap?: (ids: string[]) => string[];
  /** Replaces licence fields of registry entries in memory, by source id. */
  licence?: Record<string, Record<string, { value: string }>>;
}

/** The shared registry with some licence fields replaced in memory. */
function registryWith(licence: Options["licence"]) {
  if (licence === undefined) return shared.registry;
  return shared.registry.map((entry) =>
    Object.hasOwn(licence, entry.id)
      ? { ...entry, license: { ...(entry.license as object), ...licence[entry.id] } }
      : entry,
  );
}

function run(options: Options = {}) {
  const d = structuredClone(base) as unknown as Doc;
  d.status = options.status ?? "draft";
  options.edit?.(d);
  const text = options.rawText?.(JSON.stringify(d, null, 2)) ?? JSON.stringify(d, null, 2);
  const recordValue = options.record?.(d, text);
  const recordText =
    recordValue === undefined
      ? null
      : typeof recordValue === "string"
        ? recordValue
        : JSON.stringify(recordValue, null, 2);
  const conceptMap = options.conceptMap
    ? {
        concepts: options.conceptMap(shared.conceptMap.concepts.map((c) => c.id)).map((id) => ({
          ...(shared.conceptMap.concepts.find((c) => c.id === id) as object),
          id,
        })),
      }
    : shared.conceptMap;
  const placement = parsePlacement(
    FILE,
    text,
    recordText === null ? null : { file: RECORD_FILE, text: recordText },
  );
  const lines = runRules(
    {
      ...shared,
      registry: registryWith(options.licence),
      conceptMap: conceptMap as typeof shared.conceptMap,
      lessons: [],
      placement,
    },
    PLACEMENT_RULES,
  ).map(formatIssue);
  return { lines, text, recordText };
}

/**
 * No placement source forbids robots today, so the robots cases set this one to
 * `automated_access: no` in memory; the record then says it was read by hand (--manual-check).
 */
const BY_HAND = "src-theanalyst-what-is-xg";
/** The licence of a source a robot may not read and nobody may copy, as the PFSA page's is. */
const HAND_ONLY = { automated_access: { value: "no" }, derivative: { value: "no" } };

/** A valid record for the (edited) copy, as the verifier helper would write it. */
function goodRecord(d: Doc, over: Doc = {}) {
  const data = d as unknown as Placement;
  return {
    file: FILE,
    contentSha256: contentFileSha256("placement", data),
    author: d.author,
    verifier: "gsd-verifier/07-09",
    verifierModel: "claude-opus-5-5",
    verifiedAt: "2026-11-29T12:00:00Z",
    claims: placementClaims(data).map((c) => {
      const source = shared.registry.find((r) => r.id === c.sourceIds[0]);
      return {
        claimId: c.claimId,
        sourceId: c.sourceIds[0],
        url: source?.url,
        read: c.sourceIds[0] === BY_HAND ? "manual-check" : "automated-fetch",
        fetchedAt: "2026-11-29T10:00:00Z",
        excerptSha256: "a".repeat(64),
        excerpt: "A short paraphrase of the checked passage.",
        verdict: "supported",
      };
    }),
    ...over,
  };
}

const only = (lines: string[], id: string) => lines.every((l) => l.includes(` ${id}: `));

describe("the base file", () => {
  it("is valid and complete: a draft prints nothing", () => {
    expect(run().lines).toEqual([]);
  });

  it("holds 4 parts of 6 items, 12 concepts and 2 pitch items, with answers spread over 3 positions", () => {
    expect(base.parts.map((p) => p.items.length)).toEqual([6, 6, 6, 6]);
    expect(new Set(items(base as unknown as Doc).map((i) => i.concept)).size).toBe(12);
    expect(items(base as unknown as Doc).filter((i) => i.type === "tap-pitch")).toHaveLength(2);
    const positions = [0, 0, 0];
    for (const i of items(base as unknown as Doc)) {
      if (i.type !== "choice") continue;
      const at = i.options.findIndex((o: Doc) => o.id === i.answer);
      positions[at] = (positions[at] ?? 0) + 1;
    }
    expect(Math.max(...positions)).toBeLessThanOrEqual(10);
  });
});

describe("placement-items", () => {
  it("counts parts and their order", () => {
    const swapped = run({
      edit: (d) => {
        d.parts = [d.parts[1], d.parts[0], d.parts[2], d.parts[3]];
      },
    });
    expect(swapped.lines).toEqual([
      `${FILE}:${lineOf(swapped.text, "parts")} placement-items: Placement has 4 parts, in the order space-and-phases, the-game, watching-and-analysis, scouting-and-data; it needs exactly 4: the-game, space-and-phases, watching-and-analysis, scouting-and-data, in that order. Fix ${FILE}.`,
    ]);
    const three = run({
      edit: (d) => {
        d.parts.pop();
      },
    });
    expect(three.lines).toHaveLength(1);
    expect(three.lines[0]).toContain(
      "Placement has 3 parts, in the order the-game, space-and-phases, watching-and-analysis;",
    );
  });

  it("counts the questions of a part", () => {
    const r = run({
      edit: (d) => {
        d.parts[0].items.push({ ...item(d, "law1-touchline-range"), id: "extra-item" });
      },
    });
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "the-game")} placement-items: Placement part “the-game” has 7 questions; it needs exactly 6. Add or remove items in ${FILE}.`,
    ]);
    expect(only(r.lines, "placement-items")).toBe(true);
  });

  it("wants exactly 3 options plus “Not sure yet”", () => {
    for (const n of [2, 4]) {
      const r = run({
        edit: (d) => {
          const i = item(d, "pl-standard-pitch-size");
          if (n === 2) i.options.pop();
          else i.options.push({ id: "d", label: "A fourth option" });
        },
      });
      expect(r.lines).toEqual([
        `${FILE}:${lineOf(r.text, "pl-standard-pitch-size")} placement-items: Placement item “pl-standard-pitch-size” has ${n} options; it needs exactly 3 plus “Not sure yet”.`,
      ]);
    }
  });

  it("names a concept the concept map does not hold", () => {
    const r = run({ conceptMap: (ids) => ids.filter((id) => id !== "half-spaces") });
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "half-space-where")} placement-items: Placement item “half-space-where” tags “half-spaces”, which is not in research/concept-map.json. Fix the id.`,
      `${FILE}:${lineOf(r.text, "half-space-tap")} placement-items: Placement item “half-space-tap” tags “half-spaces”, which is not in research/concept-map.json. Fix the id.`,
    ]);
  });

  it("wants a source that the registry holds, by id or by alias", () => {
    const unknown = run({
      edit: (d) => {
        item(d, "xg-measures").sources = ["src-no-such-source"];
      },
    });
    expect(unknown.lines).toEqual([
      `${FILE}:${lineOf(unknown.text, "xg-measures")} placement-items: Placement item “xg-measures” has no source. Its answer is a factual claim; add a registry id.`,
    ]);
    const [alias] = Object.keys(shared.aliases.aliases);
    expect(alias).toBeDefined();
    expect(
      run({
        edit: (d) => {
          item(d, "xg-measures").sources = [alias as string];
        },
      }).lines,
    ).toEqual([]);
  });

  it("reports an empty source list once, as a schema break", () => {
    const r = run({
      edit: (d) => {
        item(d, "xg-measures").sources = [];
      },
    });
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]).toContain(
      `${FILE}:1 placement-items: ${FILE} does not match schemas/placement.schema.json: parts.3.items.4.sources`,
    );
    expect(r.lines[0]).toContain("Fix the file, then validate again.");
  });

  it("limits the words of the question, an option and the answer line", () => {
    const question = run({
      edit: (d) => {
        item(d, "xg-measures").question = words(26);
      },
    });
    expect(question.lines).toEqual([
      `${FILE}:${lineOf(question.text, "xg-measures")} placement-items: Placement item “xg-measures”: the question has 26 words; keep it to 25.`,
    ]);
    const option = run({
      edit: (d) => {
        item(d, "xg-measures").options[0].label = words(13);
      },
    });
    expect(option.lines).toEqual([
      `${FILE}:${lineOf(option.text, "xg-measures")} placement-items: Placement item “xg-measures”: option “a” has 13 words; keep it to 12.`,
    ]);
    const answer = run({
      edit: (d) => {
        item(d, "xg-measures").explanation = words(21);
      },
    });
    expect(answer.lines).toEqual([
      `${FILE}:${lineOf(answer.text, "xg-measures")} placement-items: Placement item “xg-measures”: the answer line has 21 words; keep it to 20.`,
    ]);
    // The limits are inclusive.
    expect(
      run({
        edit: (d) => {
          const i = item(d, "xg-measures");
          i.question = words(25);
          i.options[0].label = words(12);
          i.explanation = words(20);
        },
      }).lines,
    ).toEqual([]);
  });

  it("allows one pitch question in each of the first two parts, and nowhere else", () => {
    const clone = (d: Doc, from: string, id: string) => ({ ...structuredClone(item(d, from)), id });
    const two = run({
      edit: (d) => {
        d.parts[0].items[0] = {
          ...clone(d, "offside-zone-tap", "second-tap"),
          concept: "pitch-dimensions",
        };
      },
    });
    expect(two.lines).toEqual([
      `${FILE}:${lineOf(two.text, "the-game")} placement-items: Placement part “the-game” has 2 pitch questions; pitch questions are allowed only in the-game and space-and-phases, at most one each.`,
    ]);
    const wrongPart = run({
      edit: (d) => {
        d.parts[2].items[0] = {
          ...clone(d, "offside-zone-tap", "watch-tap"),
          concept: "watch-one-phase",
        };
      },
    });
    expect(wrongPart.lines).toEqual([
      `${FILE}:${lineOf(wrongPart.text, "watching-and-analysis")} placement-items: Placement part “watching-and-analysis” has a pitch question; pitch questions are allowed only in the-game and space-and-phases, at most one each.`,
    ]);
    const none = run({
      edit: (d) => {
        d.parts[0].items[2] = { ...clone(d, "offside-level-onside", "offside-zone-choice") };
        d.parts[1].items[1] = { ...clone(d, "half-space-where", "half-space-choice") };
      },
    });
    expect(none.lines).toEqual([
      `${FILE}:${lineOf(none.text, "parts")} placement-items: Placement has 0 pitch questions; it needs 2 to 4 in all.`,
    ]);
  });

  it("spreads the keys: no position holds more than an even share plus one (9 of 22)", () => {
    const r = run({
      edit: (d) => {
        for (const i of items(d)) if (i.type === "choice") i.answer = i.options[0].id;
      },
    });
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "answer")} placement-items: Placement answers sit in position 1 for 22 questions; spread them so no position holds more than 9.`,
    ]);
  });

  it("refuses 10 / 10 / 2, which the old fixed cap of 10 let through", () => {
    const r = run({
      edit: (d) => {
        let n = 0;
        for (const i of items(d)) {
          if (i.type !== "choice") continue;
          i.answer = i.options[n < 10 ? 0 : n < 20 ? 1 : 2].id;
          n += 1;
        }
      },
    });
    expect(r.lines).toHaveLength(2);
    expect(r.lines[0]).toContain("for 10 questions");
  });

  it("reports a file that breaks the schema, or is not JSON, once", () => {
    const noAuthor = run({
      edit: (d) => {
        delete d.author;
      },
    });
    expect(noAuthor.lines).toHaveLength(1);
    expect(noAuthor.lines[0]).toMatch(
      new RegExp(
        `^${FILE}:1 placement-items: ${FILE} does not match schemas/placement.schema.json: author: .+ Fix the file, then validate again.$`,
      ),
    );
    const broken = run({ rawText: () => "{ not json" });
    expect(broken.lines).toEqual([
      `${FILE}:1 placement-items: ${FILE} does not match schemas/placement.schema.json: it is not valid JSON. Fix the file, then validate again.`,
    ]);
    const duplicate = run({
      edit: (d) => {
        d.parts[1].items[0].id = d.parts[0].items[0].id;
      },
    });
    expect(duplicate.lines).toHaveLength(1);
    expect(duplicate.lines[0]).toContain("item ids must be unique across parts");
  });

  it("refuses a PFSA list inside the placement file: it lives in content/pfsa/pfsa.json (ADR 0020)", () => {
    const r = run({
      edit: (d) => {
        d.pfsa = {
          source: "src-pfsa-course-list",
          courses: [{ id: "level-2-x", name: "Level 2 X" }],
        };
      },
    });
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]).toMatch(
      new RegExp(
        `^${FILE}:1 placement-items: ${FILE} does not match schemas/placement.schema.json: `,
      ),
    );
  });

  it("prints nothing when the file is absent", () => {
    expect(runRules({ ...shared, lessons: [], placement: null }, PLACEMENT_RULES)).toEqual([]);
  });
});

describe("placement-concepts", () => {
  it("wants 3 concepts with 2 questions each in a part", () => {
    const r = run({
      edit: (d) => {
        item(d, "xg-point-one").concept = "event-vs-tracking-data";
      },
    });
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "scouting-and-data")} placement-concepts: Placement part “scouting-and-data” tags grading-and-scouting-reports (2), event-vs-tracking-data (3), expected-goals (1); it needs 3 concepts with 2 questions each. Retag items in ${FILE}.`,
    ]);
  });

  it("keeps the 12 concepts distinct across parts", () => {
    const r = run({
      edit: (d) => {
        item(d, "half-space-where").concept = "pitch-dimensions";
        item(d, "half-space-tap").concept = "pitch-dimensions";
      },
    });
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "space-and-phases")} placement-concepts: Placement tags “pitch-dimensions” in parts “the-game” and “space-and-phases”; each of the 12 concepts belongs to one part. Retag items in ${FILE}.`,
    ]);
  });

  it("leaves a part with the wrong question count to placement-items", () => {
    const r = run({
      edit: (d) => {
        d.parts[0].items.pop();
      },
    });
    expect(r.lines).toHaveLength(1);
    expect(only(r.lines, "placement-items")).toBe(true);
  });
});

describe("placement-verified", () => {
  const shipped = (over: Options = {}): Options => ({ status: "shipped", ...over });
  const withRecord = (edit?: (r: Doc, d: Doc) => void, over: Options = {}) =>
    run(
      shipped({
        record: (d) => {
          const record = goodRecord(d);
          edit?.(record, d);
          return record;
        },
        ...over,
      }),
    );
  const problem = (text: string) =>
    `Placement is marked shipped but ${text}. Run the placement verifier, then validate again.`;

  it("accepts a shipped file with a current record from another verifier, and a status flip", () => {
    expect(withRecord().lines).toEqual([]);
    // The record was made for the draft; shipping it keeps the record valid (status is not hashed).
    const recordOfDraft = goodRecord({ ...structuredClone(base), status: "draft" } as Doc);
    expect(run(shipped({ record: () => recordOfDraft })).lines).toEqual([]);
  });

  it("wants a verification.json", () => {
    const r = run(shipped());
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "status")} placement-verified: ${problem("has no verification.json")}`,
    ]);
  });

  it("wants a valid record", () => {
    const r = run(shipped({ record: () => "{}" }));
    expect(r.lines).toEqual([
      `${RECORD_FILE}:1 placement-verified: ${problem("its verification.json is not a valid record")}`,
    ]);
  });

  it("refuses a record dated in the future, or one whose sources were fetched after it (WR-C-02)", () => {
    const future = withRecord((rec) => {
      rec.verifiedAt = "2099-01-01T00:00:00Z";
    });
    expect(future.lines).toEqual([
      `${RECORD_FILE}:${lineOf(future.recordText as string, "verifiedAt")} placement-verified: ${problem("verification.json is dated in the future")}`,
    ]);
    const early = withRecord((rec) => {
      rec.verifiedAt = "2026-11-29T09:00:00Z";
    });
    expect(early.lines.length).toBeGreaterThan(0);
    for (const line of early.lines) {
      expect(line).toContain("was fetched after the verification was written");
    }
  });

  it("refuses a record by the file's own author", () => {
    const r = withRecord((rec) => {
      rec.verifier = "gsd-executor/07-09";
    });
    expect(r.lines).toEqual([
      `${RECORD_FILE}:${lineOf(r.recordText as string, "verifier")} placement-verified: ${problem("was verified by its own author")}`,
    ]);
  });

  it("refuses a stale content hash", () => {
    const r = withRecord((rec) => {
      rec.contentSha256 = "0".repeat(64);
    });
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "status")} placement-verified: ${problem("changed after it was verified")}`,
    ]);
  });

  it("refuses a record for another file and a model other than Opus", () => {
    const file = withRecord((rec) => {
      rec.file = "content/roles/role-cards.json";
    });
    expect(file.lines).toEqual([
      `${RECORD_FILE}:${lineOf(file.recordText as string, "file")} placement-verified: ${problem("its verification.json is for “content/roles/role-cards.json”")}`,
    ]);
    const model = withRecord((rec) => {
      rec.verifierModel = "claude-sonnet-5-5";
    });
    expect(model.lines).toEqual([
      `${RECORD_FILE}:${lineOf(model.recordText as string, "verifierModel")} placement-verified: ${problem("was not verified by Opus")}`,
    ]);
  });

  it("wants a supported claim for every item, and holds no pfsa/courses claim (ADR 0020)", () => {
    const unsupported = withRecord((rec) => {
      rec.claims.find((c: Doc) => c.claimId === "xg-measures").verdict = "unsupported";
    });
    expect(unsupported.lines).toEqual([
      `${RECORD_FILE}:${lineOf(unsupported.recordText as string, "xg-measures")} placement-verified: ${problem("has an unsupported claim “xg-measures”")}`,
    ]);
    const noItem = withRecord((rec) => {
      rec.claims = rec.claims.filter((c: Doc) => c.claimId !== "xg-measures");
    });
    expect(noItem.lines).toEqual([
      `${FILE}:${lineOf(noItem.text, "xg-measures")} placement-verified: ${problem("has an unverified claim “xg-measures”")}`,
    ]);
    // The PFSA list has its own record: a pfsa/courses entry left in the placement record is stale.
    const oldPfsa = withRecord((rec) => {
      rec.claims.push({
        claimId: "pfsa/courses",
        sourceId: "src-pfsa-course-list",
        url: "https://thepfsa.co.uk/football-scouting-courses/",
        read: "not-read",
        verdict: "unsupported",
      });
    });
    expect(oldPfsa.lines).toEqual([
      `${RECORD_FILE}:${lineOf(oldPfsa.recordText as string, "pfsa/courses")} placement-verified: ${problem("has a stale claim “pfsa/courses” in verification.json")}`,
    ]);
    const stale = withRecord((rec) => {
      rec.claims.push({ ...rec.claims[0], claimId: "removed-item" });
    });
    expect(stale.lines).toEqual([
      `${RECORD_FILE}:${lineOf(stale.recordText as string, "removed-item")} placement-verified: ${problem("has a stale claim “removed-item” in verification.json")}`,
    ]);
  });

  it("binds each record claim to the claim's own source and URL, and its excerpt to the registry", () => {
    const source = withRecord((rec) => {
      rec.claims.find((c: Doc) => c.claimId === "xg-measures").sourceId = "src-ifab-offside";
    });
    expect(source.lines).toEqual([
      `${RECORD_FILE}:${lineOf(source.recordText as string, "xg-measures")} placement-verified: ${problem(
        "records source “src-ifab-offside” for “xg-measures”, which cites “src-theanalyst-what-is-xg”",
      )}`,
    ]);
    const url = withRecord((rec) => {
      rec.claims.find((c: Doc) => c.claimId === "xg-measures").url = "https://example.org/x";
    });
    expect(url.lines).toEqual([
      `${RECORD_FILE}:${lineOf(url.recordText as string, "xg-measures")} placement-verified: ${problem(
        "records URL “https://example.org/x” for “xg-measures”, not the registry URL of “src-theanalyst-what-is-xg”",
      )}`,
    ]);
    const excerpt = withRecord((rec) => {
      const claim = rec.claims.find((c: Doc) => c.claimId === "pl-standard-pitch-size");
      claim.excerptId = "rule-k17-pitch-size";
    });
    expect(excerpt.lines).toEqual([
      `${RECORD_FILE}:${lineOf(excerpt.recordText as string, "pl-standard-pitch-size")} placement-verified: ${problem(
        "has an excerpt for “pl-standard-pitch-size” that does not match registry excerpt “rule-k17-pitch-size”",
      )}`,
    ]);
  });

  it("applies the excerpt rules to a record: 25 words, and no quote from a source that forbids it (WR-C-03)", () => {
    const long = withRecord((rec) => {
      rec.claims.find((c: Doc) => c.claimId === "xg-measures").excerpt = words(26);
    });
    expect(long.lines).toHaveLength(1);
    expect(long.lines[0]).toContain(
      "placement-verified: The excerpt for “xg-measures” has 26 words",
    );
    // A source whose terms forbid copying: its excerpt may not be the passage itself.
    const quote = "xG rates the quality of a chance from similar past shots.";
    const lifted = withRecord(
      (rec) => {
        const claim = rec.claims.find((c: Doc) => c.claimId === "xg-measures");
        claim.excerpt = quote;
        claim.excerptSha256 = excerptSha256(quote);
      },
      { licence: { [BY_HAND]: HAND_ONLY } },
    );
    expect(lifted.lines).toHaveLength(1);
    expect(lifted.lines[0]).toContain("word for word");
  });

  it("refuses a claim on a source whose terms forbid robots unless a person read it (WR-C-01 follow-up)", () => {
    const fetched = "whose terms forbid automated access";
    for (const edit of [
      (c: Doc) => {
        delete c.read;
      },
      (c: Doc) => {
        c.read = "automated-fetch";
      },
    ]) {
      const r = withRecord(
        (rec) => edit(rec.claims.find((c: Doc) => c.claimId === "xg-measures")),
        { licence: { [BY_HAND]: HAND_ONLY } },
      );
      expect(r.lines).toEqual([
        `${RECORD_FILE}:${lineOf(r.recordText as string, "xg-measures")} placement-verified: ${problem(
          `has a claim “xg-measures” recorded as an automated fetch of “${BY_HAND}”, ${fetched}; a person must read it in a browser and the verifier must record it with --manual-check`,
        )}`,
      ]);
    }
    // Read by hand, the same claim passes.
    expect(withRecord(undefined, { licence: { [BY_HAND]: HAND_ONLY } }).lines).toEqual([]);
  });

  it("takes a claim nobody read without a made-up fetch time, and keeps the file from shipping", () => {
    const r = withRecord((rec) => {
      rec.claims = rec.claims.map((c: Doc) =>
        c.claimId === "xg-measures"
          ? {
              claimId: c.claimId,
              sourceId: c.sourceId,
              url: c.url,
              read: "not-read",
              verdict: "unsupported",
            }
          : c,
      );
    });
    expect(r.lines).toEqual([
      `${RECORD_FILE}:${lineOf(r.recordText as string, "xg-measures")} placement-verified: ${problem(
        "has a claim “xg-measures” that no verifier has read; a person must check “src-theanalyst-what-is-xg” by hand",
      )}`,
    ]);
  });

  it("only gates a shipped file", () => {
    expect(run({ status: "draft", record: () => "{}" }).lines).toEqual([]);
  });
});
