// The content-file verifier helper CLI (D-25, 07-02), spawned on a temp tree: the worksheet lists
// every claim of the placement file (its 24 items), of the PFSA course list (the one claim
// pfsa/courses, its own unit since ADR 0020) or of the role cards (one per stated or typical line,
// none for a notStated field) and the current hash;
// --record writes a schema-valid record with hashed passages and no passage text; it refuses
// self-verification, a non-Opus model, a different claim set, a source or URL that does not match
// the claim, a contested verdict, an over-long excerpt, a verbatim quote the licence forbids and an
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
import { contentVerificationSchema } from "../../src/schemas/contentVerification.ts";
import { chapterSha256, contentFileSha256 } from "../lib/content/contentHash.ts";
import { excerptSha256 } from "../research/lib/excerpt-hash.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const CLI = join(ROOT, "scripts", "content", "verify-content.ts");
const AUTHOR = "gsd-executor/07-02";
// Test wording of our own, not source text.
const PASSAGE = "Test passage: the  league pitch\nsize is a fixed rectangle.";
const EXCERPT = "League matches use one standard pitch size.";

let tmp = "";

beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), "tnk-verify-content-"));
  mkdirSync(join(tmp, "research"), { recursive: true });
  mkdirSync(join(tmp, "content", "placement"), { recursive: true });
  mkdirSync(join(tmp, "content", "roles"), { recursive: true });
  mkdirSync(join(tmp, "content", "pfsa"), { recursive: true });
  for (const f of ["SOURCE_REGISTRY.json", "SOURCE_ALIASES.json", "roles.json"]) {
    cpSync(join(ROOT, "research", f), join(tmp, "research", f));
  }
  cpSync(
    join(ROOT, "content", "placement", "placement.json"),
    join(tmp, "content", "placement", "placement.json"),
  );
  cpSync(join(ROOT, "content", "pfsa", "pfsa.json"), join(tmp, "content", "pfsa", "pfsa.json"));
  cpSync(
    join(ROOT, "content", "roles", "role-cards.json"),
    join(tmp, "content", "roles", "role-cards.json"),
  );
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

type Kind = "placement" | "pfsa";
const sheetPath = (kind: Kind) => join("test-results", "verify", `${kind}.worksheet.json`);
const recordPath = (kind: Kind = "placement") => join(tmp, "content", kind, "verification.json");
const placementPath = () => join(tmp, "content", "placement", "placement.json");
const pfsaPath = () => join(tmp, "content", "pfsa", "pfsa.json");

interface Template {
  claimId: string;
  sourceId: string;
  url: string;
}

function sheet(kind: Kind = "placement") {
  expect(cli("--worksheet", kind).code).toBe(0);
  return JSON.parse(readFileSync(join(tmp, sheetPath(kind)), "utf8")) as {
    contentSha256: string;
    author: string;
    claims: { claimId: string; text: string; sourceIds: string[]; sources: { url: string }[] }[];
    verdictsTemplate: Template[];
  };
}

/** A verdicts file for every claim of the worksheet; `patch` edits one claim by id. */
function verdicts(
  patch: Record<string, Record<string, unknown>> = {},
  drop: string[] = [],
  kind: Kind = "placement",
): string {
  const list = sheet(kind)
    .verdictsTemplate.filter((t) => !drop.includes(t.claimId))
    .map((t) => ({
      claimId: t.claimId,
      sourceId: t.sourceId,
      url: t.url,
      fetchedAt: "2026-11-29T10:00:00Z",
      passage: PASSAGE,
      excerpt: EXCERPT,
      verdict: "supported",
      ...patch[t.claimId],
    }));
  const file = join(tmp, "test-results", "verdicts.json");
  writeFileSync(file, JSON.stringify(list), "utf8");
  return file;
}

// The PFSA course page forbids automated access, so a PFSA record names it as read by hand. No
// placement source forbids robots, so a placement record needs no --manual-check (ADR 0020).
const BY_HAND = "src-pfsa-course-list";

function record(
  file: string,
  verifier: string,
  model: string,
  manualCheck: string | null = null,
  kind: Kind = "placement",
) {
  return cli(
    "--record",
    kind,
    "--verdicts",
    file,
    "--verifier",
    verifier,
    "--model",
    model,
    ...(manualCheck === null ? [] : ["--manual-check", manualCheck]),
  );
}

function setAutomatedAccess(sourceId: string, value: string) {
  const file = join(tmp, "research", "SOURCE_REGISTRY.json");
  const registry = JSON.parse(readFileSync(file, "utf8"));
  registry.find((e: { id: string }) => e.id === sourceId).license.automated_access.value = value;
  writeFileSync(file, JSON.stringify(registry), "utf8");
}

function setLicence(sourceId: string, derivative: string) {
  const file = join(tmp, "research", "SOURCE_REGISTRY.json");
  const registry = JSON.parse(readFileSync(file, "utf8"));
  registry.find((e: { id: string }) => e.id === sourceId).license.derivative.value = derivative;
  writeFileSync(file, JSON.stringify(registry), "utf8");
}

describe("verify-content --worksheet", () => {
  it("lists the 24 items, and no PFSA claim, with sources, registry urls and the hash", () => {
    const s = sheet();
    const placement = JSON.parse(readFileSync(placementPath(), "utf8"));
    expect(s.contentSha256).toBe(contentFileSha256("placement", placement));
    expect(s.author).toBe(AUTHOR);
    expect(s.claims).toHaveLength(24);
    expect(s.claims.map((c) => c.claimId)).not.toContain("pfsa/courses");
    expect(s.claims.at(-1)?.claimId).toBe("xg-point-one");
    const first = s.claims[0];
    expect(first?.claimId).toBe("pl-standard-pitch-size");
    expect(first?.text).toContain("105 m by 68 m");
    expect(first?.sources[0]?.url).toMatch(/^https?:\/\//);
    const tap = s.claims.find((c) => c.claimId === "offside-zone-tap");
    expect(tap?.text).toContain("x from 85 to 105 m");
    // The vertices of a zone and the wrong options reach the verifier (WR-C-05).
    expect(tap?.text).toContain("with corners (");
    expect(s.claims.find((c) => c.claimId === "xg-measures")?.text).toContain("Options shown: ");
    expect(s.verdictsTemplate).toHaveLength(24);
  });

  it("lists the one PFSA claim with its source, registry url and the PFSA hash (ADR 0020)", () => {
    const s = sheet("pfsa");
    expect(s.contentSha256).toBe(
      contentFileSha256("pfsa", JSON.parse(readFileSync(pfsaPath(), "utf8"))),
    );
    expect(s.author).toBe(AUTHOR);
    expect(s.claims.map((c) => c.claimId)).toEqual(["pfsa/courses"]);
    expect(s.claims[0]?.sourceIds).toEqual([BY_HAND]);
    expect(s.claims[0]?.text).toContain("Level 2 Talent Identification");
    expect(s.verdictsTemplate).toHaveLength(1);
  });

  it("exits 2 for an unknown content file, a bad flag or a missing file", () => {
    expect(cli("--worksheet", "no-such-file").code).toBe(2);
    expect(cli("--worksheet", "toString").code).toBe(2);
    expect(cli("--nope").code).toBe(2);
    rmSync(placementPath());
    expect(cli("--worksheet", "placement").code).toBe(2);
  });
});

describe("verify-content --record, sources that forbid automated access (WR-C-01)", () => {
  it("shows the automated-access term of each source on the worksheet", () => {
    const pfsa = sheet("pfsa").claims.find((c) => c.claimId === "pfsa/courses");
    expect(pfsa?.sources[0]).toMatchObject({ automatedAccess: "no" });
  });

  it("refuses a source whose terms say no, until --manual-check names it", () => {
    const refused = record(
      verdicts({}, [], "pfsa"),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
      null,
      "pfsa",
    );
    expect(refused.code).toBe(1);
    expect(refused.err).toContain("forbids automated access");
    expect(refused.err).toContain("--manual-check src-pfsa-course-list");
    expect(existsSync(recordPath("pfsa"))).toBe(false);
    const ok = record(
      verdicts({}, [], "pfsa"),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
      BY_HAND,
      "pfsa",
    );
    expect(ok.code).toBe(0);
  });

  it("refuses any other source set to no, and a --manual-check for a different source", () => {
    expect(record(verdicts(), "gsd-verifier/07-09", "claude-opus-5-5").code).toBe(0);
    rmSync(recordPath());
    setAutomatedAccess("src-theanalyst-what-is-xg", "no");
    const other = record(verdicts(), "gsd-verifier/07-09", "claude-opus-5-5");
    expect(other.code).toBe(1);
    expect(other.err).toContain("src-theanalyst-what-is-xg");
    const wrong = record(
      verdicts({}, [], "pfsa"),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
      "src-theanalyst-what-is-xg",
      "pfsa",
    );
    expect(wrong.code).toBe(1);
    const both = record(
      verdicts(),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
      "src-theanalyst-what-is-xg",
    );
    expect(both.code).toBe(0);
  });
});

describe("verify-content --record, how each source was read (WR-C-01 follow-up)", () => {
  const readRecord = () =>
    contentVerificationSchema.parse(JSON.parse(readFileSync(recordPath(), "utf8")));
  const readPfsaRecord = () =>
    contentVerificationSchema.parse(JSON.parse(readFileSync(recordPath("pfsa"), "utf8")));
  const notRead = (claimId: string, kind: Kind) => {
    const t = sheet(kind).verdictsTemplate.find((x) => x.claimId === claimId) as Template;
    return { claimId, sourceId: t.sourceId, url: t.url, read: "not-read" };
  };
  /** A verdicts file where `ids` are not-read entries and every other claim is read. */
  function withNotRead(ids: string[], kind: Kind = "placement"): string {
    const file = verdicts({}, [], kind);
    const list = JSON.parse(readFileSync(file, "utf8")) as { claimId: string }[];
    const next = list.map((v) => (ids.includes(v.claimId) ? notRead(v.claimId, kind) : v));
    writeFileSync(file, JSON.stringify(next), "utf8");
    return file;
  }

  it("keeps --manual-check in the record: a hand check is told apart from a fetch", () => {
    const pfsa = verdicts({}, [], "pfsa");
    expect(record(pfsa, "gsd-verifier/07-09", "claude-opus-5-5", BY_HAND, "pfsa").code).toBe(0);
    expect(readPfsaRecord().claims.map((c) => c.read)).toEqual(["manual-check"]);
    expect(record(verdicts(), "gsd-verifier/07-09", "claude-opus-5-5").code).toBe(0);
    const rec = readRecord();
    expect(rec.claims.length).toBe(24);
    for (const c of rec.claims) expect(c.read).toBe("automated-fetch");
  });

  it("records a claim nobody could read as not-read, with no fetch time, passage hash or excerpt", () => {
    const r = record(
      withNotRead(["pfsa/courses"], "pfsa"),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
      null,
      "pfsa",
    );
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    expect(r.out).toContain("1 not read and needing a manual check");
    const pfsa = readPfsaRecord().claims.find((c) => c.claimId === "pfsa/courses");
    expect(pfsa).toEqual({
      claimId: "pfsa/courses",
      sourceId: "src-pfsa-course-list",
      url: "https://thepfsa.co.uk/football-scouting-courses/",
      read: "not-read",
      verdict: "unsupported",
    });
  });

  it("refuses a not-read claim whose source --manual-check says a person read", () => {
    const r = record(
      withNotRead(["pfsa/courses"], "pfsa"),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
      BY_HAND,
      "pfsa",
    );
    expect(r.code).toBe(1);
    expect(r.err).toContain("marked not-read, but --manual-check");
    expect(existsSync(recordPath("pfsa"))).toBe(false);
  });

  it("writes the PFSA record next to its own file and refuses a pfsa/courses verdict in the placement record", () => {
    const ok = record(
      verdicts({}, [], "pfsa"),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
      BY_HAND,
      "pfsa",
    );
    expect(ok.code).toBe(0);
    const rec = readPfsaRecord();
    expect(rec.file).toBe("content/pfsa/pfsa.json");
    expect(rec.contentSha256).toBe(
      contentFileSha256("pfsa", JSON.parse(readFileSync(pfsaPath(), "utf8"))),
    );
    expect(existsSync(recordPath())).toBe(false);
    const mixed = record(
      verdicts({ "xg-measures": { claimId: "pfsa/courses" } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(mixed.code).toBe(1);
    expect(mixed.err).toContain("Claim “pfsa/courses” is not in the placement file");
  });

  it("refuses --manual-check for a source no read verdict cites", () => {
    const r = record(verdicts(), "gsd-verifier/07-09", "claude-opus-5-5", "src-youtube-terms");
    expect(r.code).toBe(1);
    expect(r.err).toContain("--manual-check names “src-youtube-terms”");
    expect(existsSync(recordPath())).toBe(false);
  });

  it("refuses a not-read entry that still carries a passage, and a read entry that sets read itself", () => {
    const file = withNotRead(["xg-measures"]);
    const list = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>[];
    const xg = list.find((v) => v.claimId === "xg-measures") as Record<string, unknown>;
    xg.passage = PASSAGE;
    writeFileSync(file, JSON.stringify(list), "utf8");
    expect(record(file, "gsd-verifier/07-09", "claude-opus-5-5").code).toBe(2);
    const own = record(
      verdicts({ "xg-measures": { read: "manual-check" } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(own.code).toBe(2);
    expect(existsSync(recordPath())).toBe(false);
  });
});

describe("verify-content --record", () => {
  it("exits 2 when the verdicts, verifier or model is missing", () => {
    expect(cli("--record", "placement").code).toBe(2);
    expect(cli("--record", "placement", "--verdicts", "x.json", "--verifier", "v").code).toBe(2);
  });

  it("writes a schema-valid record with hashed passages and no passage text", () => {
    const r = record(verdicts(), "gsd-verifier/07-09", "claude-opus-5-5");
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    const text = readFileSync(recordPath(), "utf8");
    expect(text).not.toContain("passage");
    expect(text).not.toContain("fixed rectangle");
    const rec = contentVerificationSchema.parse(JSON.parse(text));
    const placement = JSON.parse(readFileSync(placementPath(), "utf8"));
    expect(rec).toMatchObject({
      file: "content/placement/placement.json",
      contentSha256: contentFileSha256("placement", placement),
      author: AUTHOR,
      verifier: "gsd-verifier/07-09",
      verifierModel: "claude-opus-5-5",
      verifiedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/),
    });
    expect(rec.claims).toHaveLength(24);
    expect(rec.claims[0]?.claimId).toBe("pl-standard-pitch-size");
    const first = rec.claims[0];
    expect(first !== undefined && "excerptSha256" in first ? first.excerptSha256 : null).toBe(
      excerptSha256(PASSAGE),
    );
  });

  it("refuses when the verifier is the file author or shares the author's role", () => {
    for (const verifier of [AUTHOR, "gsd-executor/07-09"]) {
      const r = record(verdicts(), verifier, "claude-opus-5-5");
      expect(r.code).toBe(1);
      expect(r.err).toContain("author");
      expect(existsSync(recordPath())).toBe(false);
    }
  });

  it("refuses a model other than Opus", () => {
    const r = record(verdicts(), "gsd-verifier/07-09", "claude-sonnet-5-5");
    expect(r.code).toBe(1);
    expect(r.err).toContain("Opus");
    expect(existsSync(recordPath())).toBe(false);
  });

  it("refuses when the claim set differs from the file's", () => {
    const missing = record(verdicts({}, ["xg-measures"]), "gsd-verifier/07-09", "claude-opus-5-5");
    expect(missing.code).toBe(1);
    expect(missing.err).toContain("Claim “xg-measures” has no verdict");
    const extra = record(
      verdicts({ "xg-measures": { claimId: "not-an-item" } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(extra.code).toBe(1);
    expect(extra.err).toContain("Claim “not-an-item” is not in the placement file");
    expect(existsSync(recordPath())).toBe(false);
  });

  it("refuses a source or URL that does not match the claim", () => {
    const wrongUrl = record(
      verdicts({ "xg-measures": { url: "https://example.org/elsewhere" } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(wrongUrl.code).toBe(1);
    expect(wrongUrl.err).toContain("not the registry URL");
    const wrongSource = record(
      verdicts({ "xg-measures": { sourceId: "src-ifab-offside" } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(wrongSource.code).toBe(1);
    expect(wrongSource.err).toContain("which cites");
    expect(existsSync(recordPath())).toBe(false);
  });

  it("refuses a record that breaks its schema in plain words, not a stack trace (IN-C-03)", () => {
    const r = record(verdicts(), "x".repeat(121), "claude-opus-5-5");
    expect(r.code).toBe(1);
    expect(r.err).toContain("verify-content: refused: the record breaks its schema at verifier");
    expect(r.err).not.toContain("ZodError");
    expect(existsSync(recordPath())).toBe(false);
  });

  it("refuses a contested verdict", () => {
    const r = record(
      verdicts({ "xg-measures": { verdict: "contested" } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(r.code).toBe(1);
    expect(r.err).toContain("must be settled");
  });

  it("refuses an excerpt over 25 words", () => {
    const long = Array.from({ length: 26 }, (_, i) => `w${i}`).join(" ");
    const r = record(
      verdicts({ "xg-measures": { excerpt: long } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(r.code).toBe(1);
    expect(r.err).toContain("26 words");
  });

  it("refuses a verbatim quote of a source whose licence forbids it", () => {
    setLicence("src-theanalyst-what-is-xg", "no");
    const r = record(
      verdicts({ "xg-measures": { passage: EXCERPT, excerpt: EXCERPT } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(r.code).toBe(1);
    expect(r.err).toContain("word for word");
    expect(existsSync(recordPath())).toBe(false);
  });

  it("refuses a quote lifted from a longer passage when the licence forbids it (WR-C-04)", () => {
    setLicence("src-theanalyst-what-is-xg", "no");
    const page = `An intro line about nothing in particular. ${EXCERPT} A closing line about something else.`;
    const lifted = record(
      verdicts({ "xg-measures": { passage: page, excerpt: EXCERPT } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(lifted.code).toBe(1);
    expect(lifted.err).toContain("copies a run of the passage word for word");
    expect(existsSync(recordPath())).toBe(false);
    const own = record(
      verdicts({ "xg-measures": { passage: page, excerpt: "A short paraphrase in other words." } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(own.code).toBe(0);
  });

  it("allows the same lift when the licence allows quoting", () => {
    const page = `An intro line about nothing in particular. ${EXCERPT} A closing line about something else.`;
    const r = record(
      verdicts({ "xg-measures": { passage: page, excerpt: EXCERPT } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(r.code).toBe(0);
  });

  it("refuses an excerptId whose registry hash differs from the passage", () => {
    const r = record(
      verdicts({ "pl-standard-pitch-size": { excerptId: "rule-k17-pitch-size" } }),
      "gsd-verifier/07-09",
      "claude-opus-5-5",
    );
    expect(r.code).toBe(1);
    expect(r.err).toContain("does not hash to registry excerpt “rule-k17-pitch-size”");
  });
});

describe("verify-content role-cards", () => {
  const cardsPath = () => join(tmp, "content", "roles", "role-cards.json");
  const cardsRecordPath = () => join(tmp, "content", "roles", "verification.json");
  const CARDS_AUTHOR = "gsd-executor/07-06";

  interface RoleSheet {
    contentSha256: string;
    author: string;
    claims: { claimId: string; text: string; sourceIds: string[]; sources: { url: string }[] }[];
    verdictsTemplate: Template[];
  }

  function cardsSheet(): RoleSheet {
    expect(cli("--worksheet", "role-cards").code).toBe(0);
    return JSON.parse(
      readFileSync(join(tmp, "test-results", "verify", "role-cards.worksheet.json"), "utf8"),
    ) as RoleSheet;
  }

  function cardsVerdicts(drop: string[] = []): string {
    const list = cardsSheet()
      .verdictsTemplate.filter((t) => !drop.includes(t.claimId))
      .map((t) => ({
        claimId: t.claimId,
        sourceId: t.sourceId,
        url: t.url,
        fetchedAt: "2026-11-29T10:00:00Z",
        passage: PASSAGE,
        excerpt: EXCERPT,
        verdict: "supported",
      }));
    const file = join(tmp, "test-results", "verdicts.json");
    writeFileSync(file, JSON.stringify(list), "utf8");
    return file;
  }

  /** The lines of the file that a source states or shows as typical, counted from the data. */
  function expectedClaimIds(): string[] {
    const data = JSON.parse(readFileSync(cardsPath(), "utf8")) as {
      roles: Record<string, unknown>[];
    };
    const ids: string[] = [];
    for (const card of data.roles) {
      for (const field of ["purpose", "reportsTo", "responsibilities", "decisions"]) {
        const id = field === "reportsTo" ? "reports-to" : field;
        const value = card[field];
        const lines = value === undefined ? [] : Array.isArray(value) ? value : [value];
        lines.forEach((line, i) => {
          if (!("notStated" in (line as object))) ids.push(`${card.id}/${id}/${i + 1}`);
        });
      }
    }
    return ids;
  }

  it("lists one claim per stated or typical line and none for a notStated field", () => {
    const s = cardsSheet();
    const ids = expectedClaimIds();
    expect(s.claims.map((c) => c.claimId)).toEqual(ids);
    expect(s.verdictsTemplate).toHaveLength(ids.length);
    expect(ids.length).toBeGreaterThan(40);
    expect(ids[0]).toBe("sporting-director/purpose/1");
    expect(ids).toContain("sporting-director/responsibilities/4");
    // head-of-performance states no reporting line; the 6 notStated reporting lines make no claim.
    expect(ids).not.toContain("head-of-performance/reports-to/1");
    expect(ids).not.toContain("data-engineer/reports-to/1");
    expect(s.author).toBe(CARDS_AUTHOR);
    expect(s.contentSha256).toBe(
      contentFileSha256("role-cards", JSON.parse(readFileSync(cardsPath(), "utf8"))),
    );
    const first = s.claims[0];
    expect(first?.text).toContain("Sporting Director");
    expect(first?.text).toContain("purpose");
    expect(first?.sources[0]?.url).toMatch(/^https?:\/\//);
    expect(s.claims.find((c) => c.claimId === "sporting-director/reports-to/1")?.text).toContain(
      "(to “board”)",
    );
  });

  it("writes a schema-valid record next to the file and refuses the author", () => {
    const file = cardsVerdicts();
    const refused = cli(
      "--record",
      "role-cards",
      "--verdicts",
      file,
      "--verifier",
      CARDS_AUTHOR,
      "--model",
      "claude-opus-5-5",
    );
    expect(refused.code).toBe(1);
    expect(existsSync(cardsRecordPath())).toBe(false);
    const ok = cli(
      "--record",
      "role-cards",
      "--verdicts",
      file,
      "--verifier",
      "gsd-verifier/07-10",
      "--model",
      "claude-opus-5-5",
    );
    expect(ok.code).toBe(0);
    const rec = contentVerificationSchema.parse(
      JSON.parse(readFileSync(cardsRecordPath(), "utf8")),
    );
    expect(rec.file).toBe("content/roles/role-cards.json");
    expect(rec.claims.map((c) => c.claimId)).toEqual(expectedClaimIds());
    expect(rec.contentSha256).toBe(
      contentFileSha256("role-cards", JSON.parse(readFileSync(cardsPath(), "utf8"))),
    );
    expect(readFileSync(cardsRecordPath(), "utf8")).not.toContain("Test passage");
  });

  it("refuses a claim set that misses a line and a model other than Opus", () => {
    const missing = cli(
      "--record",
      "role-cards",
      "--verdicts",
      cardsVerdicts(["head-coach/purpose/1"]),
      "--verifier",
      "gsd-verifier/07-10",
      "--model",
      "claude-opus-5-5",
    );
    expect(missing.code).toBe(1);
    expect(missing.err).toContain("Claim “head-coach/purpose/1” has no verdict.");
    const model = cli(
      "--record",
      "role-cards",
      "--verdicts",
      cardsVerdicts(),
      "--verifier",
      "gsd-verifier/07-10",
      "--model",
      "claude-sonnet-5-5",
    );
    expect(model.code).toBe(1);
    expect(model.err).toContain("must be Opus");
  });

  it("exits 2 when the file is missing or breaks its schema", () => {
    writeFileSync(cardsPath(), "{}", "utf8");
    expect(cli("--worksheet", "role-cards").code).toBe(2);
    rmSync(cardsPath());
    expect(cli("--worksheet", "role-cards").code).toBe(2);
  });
});

// A Watch Gym mission is a checked file of its own (08-15, D-26): the kind is watch-gym/<mission id>,
// the worksheet lists the match facts, the watch items and per question the question with its answer
// key and the reveal text, and the record sits beside the mission.
describe("verify-content watch-gym missions", () => {
  const ID = "wg1-city-liverpool-shot-spot";
  const KIND = `watch-gym/${ID}`;
  const dir = () => join(tmp, "content", "watch-gym", "level-1", ID);
  const missionFile = () => join(dir(), "mission.json");
  const missionRecord = () => join(dir(), "verification.json");
  const missionSheet = () =>
    join(tmp, "test-results", "verify", "watch-gym", `${ID}.worksheet.json`);

  beforeEach(() => {
    mkdirSync(dir(), { recursive: true });
    cpSync(join(ROOT, "content", "watch-gym", "level-1", ID, "mission.json"), missionFile());
  });

  function missionVerdicts(drop: string[] = []): string {
    expect(cli("--worksheet", KIND).code).toBe(0);
    const sheetJson = JSON.parse(readFileSync(missionSheet(), "utf8")) as {
      verdictsTemplate: Template[];
    };
    const list = sheetJson.verdictsTemplate
      .filter((t) => !drop.includes(t.claimId))
      .map((t) => ({
        claimId: t.claimId,
        sourceId: t.sourceId,
        url: t.url,
        fetchedAt: "2026-11-29T10:00:00Z",
        passage: PASSAGE,
        excerpt: EXCERPT,
        verdict: "supported",
      }));
    const file = join(tmp, "test-results", "mission-verdicts.json");
    writeFileSync(file, JSON.stringify(list), "utf8");
    return file;
  }

  function missionRecordRun(file: string, verifier: string, model: string) {
    return cli("--record", KIND, "--verdicts", file, "--verifier", verifier, "--model", model);
  }

  it("lists the match facts, the watch items, the question with its key and the reveal as claims", () => {
    const r = cli("--worksheet", KIND);
    expect(r.code).toBe(0);
    expect(r.out).toContain("5 claims");
    const mission = JSON.parse(readFileSync(missionFile(), "utf8"));
    const s = JSON.parse(readFileSync(missionSheet(), "utf8")) as {
      kind: string;
      file: string;
      author: string;
      contentSha256: string;
      claims: { claimId: string; text: string; sourceIds: string[]; sources: { url: string }[] }[];
    };
    expect(s.kind).toBe(KIND);
    expect(s.file).toBe(`content/watch-gym/level-1/${ID}/mission.json`);
    expect(s.author).toBe(mission.author);
    expect(s.contentSha256).toBe(contentFileSha256("watch-gym", mission));
    expect(s.claims.map((c) => c.claimId)).toEqual([
      "match-facts",
      "watch-items/1",
      "watch-items/2",
      "shot-spot/question",
      "shot-spot/reveal",
    ]);
    const byId = new Map(s.claims.map((c) => [c.claimId, c]));
    expect(byId.get("shot-spot/question")?.text).toContain(mission.questions[0].prompt);
    expect(byId.get("shot-spot/question")?.text).toContain("x = 99.5 m, y = 24.84 m");
    expect(byId.get("shot-spot/question")?.text).toContain("within 4 m");
    expect(byId.get("shot-spot/reveal")?.text).toContain(mission.questions[0].revealText);
    expect(byId.get("match-facts")?.text).toContain("Manchester City 5-0 Liverpool");
    expect(byId.get("match-facts")?.text).toContain("Licence CC BY 4.0");
    expect(byId.get("watch-items/1")?.text).toContain(mission.mission[0]);
    for (const c of s.claims) expect(c.sources.every((x) => x.url !== null)).toBe(true);
  });

  it("keeps the hash when only status changes, and moves it when the reveal changes", () => {
    const sha = () => {
      expect(cli("--worksheet", KIND).code).toBe(0);
      return (JSON.parse(readFileSync(missionSheet(), "utf8")) as { contentSha256: string })
        .contentSha256;
    };
    const base = sha();
    const mission = JSON.parse(readFileSync(missionFile(), "utf8"));
    writeFileSync(missionFile(), JSON.stringify({ ...mission, status: "shipped" }), "utf8");
    expect(sha()).toBe(base);
    mission.questions[0].revealText = "A different reveal.";
    writeFileSync(missionFile(), JSON.stringify(mission), "utf8");
    expect(sha()).not.toBe(base);
  });

  it("exits 2 for a bad mission id, a path trick and a mission that does not exist", () => {
    expect(cli("--worksheet", "watch-gym/Not_Kebab").code).toBe(2);
    expect(cli("--worksheet", "watch-gym/../placement").code).toBe(2);
    const missing = cli("--worksheet", "watch-gym/no-such-mission");
    expect(missing.code).toBe(2);
    expect(missing.err).toContain("not found");
  });

  it("writes a schema-valid record beside the mission and no passage text", () => {
    const r = missionRecordRun(missionVerdicts(), "gsd-verifier/08-21", "claude-opus-5-5");
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    const text = readFileSync(missionRecord(), "utf8");
    expect(text).not.toContain("passage");
    const rec = contentVerificationSchema.parse(JSON.parse(text));
    const mission = JSON.parse(readFileSync(missionFile(), "utf8"));
    expect(rec).toMatchObject({
      file: `content/watch-gym/level-1/${ID}/mission.json`,
      contentSha256: contentFileSha256("watch-gym", mission),
      author: mission.author,
      verifier: "gsd-verifier/08-21",
      verifierModel: "claude-opus-5-5",
    });
    expect(rec.claims).toHaveLength(5);
    expect(rec.claims[0]?.read).toBe("automated-fetch");
  });

  it("refuses a verifier who is the author or shares the author's role, and a model other than Opus", () => {
    const file = missionVerdicts();
    const mission = JSON.parse(readFileSync(missionFile(), "utf8"));
    for (const verifier of [mission.author, "gsd-executor/08-21"]) {
      const r = missionRecordRun(file, verifier, "claude-opus-5-5");
      expect(r.code).toBe(1);
      expect(r.err).toContain("author");
    }
    const model = missionRecordRun(file, "gsd-verifier/08-21", "claude-sonnet-5-5");
    expect(model.code).toBe(1);
    expect(model.err).toContain("must be Opus");
    expect(existsSync(missionRecord())).toBe(false);
  });

  it("refuses a claim set that misses a claim, and a claim the mission does not hold", () => {
    const missing = missionRecordRun(
      missionVerdicts(["shot-spot/reveal"]),
      "gsd-verifier/08-21",
      "claude-opus-5-5",
    );
    expect(missing.code).toBe(1);
    expect(missing.err).toContain("“shot-spot/reveal” has no verdict");
    expect(existsSync(missionRecord())).toBe(false);
  });
});

// A chapter wrap-up is checked per chapter (08-19, D-22): the kind is chapters/<chapter id>, the
// worksheet lists the task, the scout prompt and each model-answer point, and the record sits in the
// track's verification folder.
describe("verify-content chapter wrap-ups", () => {
  const ID = "the-pitch";
  const KIND = `chapters/${ID}`;
  const trackDir = () => join(tmp, "content", "tracks", "t01-the-game");
  const chaptersFile = () => join(trackDir(), "chapters.json");
  const chapterRecord = () => join(trackDir(), "verification", `${ID}.json`);
  const chapterSheet = () =>
    join(tmp, "test-results", "verify", "chapters", `${ID}.worksheet.json`);
  const chapter = () =>
    JSON.parse(readFileSync(chaptersFile(), "utf8")).chapters.find(
      (c: { id: string }) => c.id === ID,
    );

  beforeEach(() => {
    mkdirSync(trackDir(), { recursive: true });
    cpSync(join(ROOT, "content", "tracks", "t01-the-game", "chapters.json"), chaptersFile());
  });

  function chapterVerdicts(drop: string[] = []): string {
    expect(cli("--worksheet", KIND).code).toBe(0);
    const sheetJson = JSON.parse(readFileSync(chapterSheet(), "utf8")) as {
      verdictsTemplate: Template[];
    };
    const list = sheetJson.verdictsTemplate
      .filter((t) => !drop.includes(t.claimId))
      .map((t) => ({
        claimId: t.claimId,
        sourceId: t.sourceId,
        url: t.url,
        fetchedAt: "2026-11-29T10:00:00Z",
        passage: PASSAGE,
        excerpt: EXCERPT,
        verdict: "supported",
      }));
    const file = join(tmp, "test-results", "chapter-verdicts.json");
    writeFileSync(file, JSON.stringify(list), "utf8");
    return file;
  }

  function chapterRecordRun(file: string, verifier: string, model: string) {
    return cli("--record", KIND, "--verdicts", file, "--verifier", verifier, "--model", model);
  }

  it("lists the task, the scout prompt and each model-answer point as claims", () => {
    const r = cli("--worksheet", KIND);
    expect(r.code).toBe(0);
    expect(r.out).toContain("5 claims");
    const c = chapter();
    const s = JSON.parse(readFileSync(chapterSheet(), "utf8")) as {
      kind: string;
      file: string;
      author: string;
      contentSha256: string;
      claims: { claimId: string; text: string; sourceIds: string[]; sources: { url: string }[] }[];
    };
    expect(s.kind).toBe(KIND);
    expect(s.file).toBe(`content/tracks/t01-the-game/chapters.json#${ID}`);
    expect(s.author).toBe(c.author);
    expect(s.contentSha256).toBe(chapterSha256(c));
    expect(s.claims.map((x) => x.claimId)).toEqual([
      "task",
      "scout-prompt",
      "scout-answer/1",
      "scout-answer/2",
      "scout-answer/3",
    ]);
    const byId = new Map(s.claims.map((x) => [x.claimId, x]));
    expect(byId.get("task")?.text).toContain(c.end.task.prompt);
    expect(byId.get("scout-prompt")?.text).toContain(c.end.scout.prompt);
    c.end.scout.modelAnswer.forEach((p: { text: string; sources: string[] }, i: number) => {
      expect(byId.get(`scout-answer/${i + 1}`)?.text).toContain(p.text);
      expect(byId.get(`scout-answer/${i + 1}`)?.sourceIds).toEqual(p.sources);
    });
    for (const x of s.claims) expect(x.sources.every((y) => y.url !== null)).toBe(true);
  });

  it("keeps the hash when another chapter changes, and moves it when the task changes", () => {
    const sha = () => {
      expect(cli("--worksheet", KIND).code).toBe(0);
      return (JSON.parse(readFileSync(chapterSheet(), "utf8")) as { contentSha256: string })
        .contentSha256;
    };
    const base = sha();
    const file = JSON.parse(readFileSync(chaptersFile(), "utf8"));
    const second = structuredClone(file.chapters[0]);
    second.id = "the-ball";
    second.title = "The ball";
    second.lessons = ["a-ball-lesson"];
    second.end.task.prompt = "A different task for another chapter.";
    file.chapters.push(second);
    writeFileSync(chaptersFile(), JSON.stringify(file), "utf8");
    expect(sha()).toBe(base);
    file.chapters[0].end.task.prompt = "A different task.";
    writeFileSync(chaptersFile(), JSON.stringify(file), "utf8");
    expect(sha()).not.toBe(base);
  });

  it("exits 2 for a bad chapter id, a path trick, a missing chapter and a chapter with no wrap-up", () => {
    expect(cli("--worksheet", "chapters/Not_Kebab").code).toBe(2);
    expect(cli("--worksheet", "chapters/../placement").code).toBe(2);
    const missing = cli("--worksheet", "chapters/no-such-chapter");
    expect(missing.code).toBe(2);
    expect(missing.err).toContain("not in");
    const file = JSON.parse(readFileSync(chaptersFile(), "utf8"));
    delete file.chapters[0].end;
    writeFileSync(chaptersFile(), JSON.stringify(file), "utf8");
    const none = cli("--worksheet", KIND);
    expect(none.code).toBe(2);
    expect(none.err).toContain("no wrap-up");
  });

  it("writes a schema-valid record in the track's verification folder and no passage text", () => {
    const r = chapterRecordRun(chapterVerdicts(), "gsd-verifier/08-21", "claude-opus-5-5");
    expect(r.err).toBe("");
    expect(r.code).toBe(0);
    const text = readFileSync(chapterRecord(), "utf8");
    expect(text).not.toContain("passage");
    const rec = contentVerificationSchema.parse(JSON.parse(text));
    expect(rec).toMatchObject({
      file: `content/tracks/t01-the-game/chapters.json#${ID}`,
      contentSha256: chapterSha256(chapter()),
      author: chapter().author,
      verifier: "gsd-verifier/08-21",
      verifierModel: "claude-opus-5-5",
    });
    expect(rec.claims).toHaveLength(5);
    expect(rec.claims[0]?.read).toBe("automated-fetch");
  });

  it("refuses the author as verifier, a role the author shares, and a model other than Opus", () => {
    const file = chapterVerdicts();
    for (const verifier of [chapter().author, "gsd-executor/08-21"]) {
      const r = chapterRecordRun(file, verifier, "claude-opus-5-5");
      expect(r.code).toBe(1);
      expect(r.err).toContain("author");
    }
    const model = chapterRecordRun(file, "gsd-verifier/08-21", "claude-sonnet-5-5");
    expect(model.code).toBe(1);
    expect(model.err).toContain("must be Opus");
    expect(existsSync(chapterRecord())).toBe(false);
  });

  it("refuses a claim set that misses a claim", () => {
    const missing = chapterRecordRun(
      chapterVerdicts(["scout-answer/2"]),
      "gsd-verifier/08-21",
      "claude-opus-5-5",
    );
    expect(missing.code).toBe(1);
    expect(missing.err).toContain("“scout-answer/2” has no verdict");
    expect(existsSync(chapterRecord())).toBe(false);
  });
});
