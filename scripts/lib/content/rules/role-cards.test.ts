// The role-card rules beyond the one-line fixtures (07-06 Task 2), on the pattern of
// shippable.test.ts and placement.test.ts: the base is the `role-cards-verified` fixture's
// role-cards.json (a full, valid 15-card file), each row clones it, breaks it in exactly one way,
// serialises it with JSON.stringify(value, null, 2), runs only the two role-cards rules and asserts
// the printed lines in the 07-UI-SPEC terminal wording. Every row also asserts that no line comes
// from the other role-cards rule.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SENIOR_ROLE_IDS } from "../../../../src/schemas/roleCards.ts";
import { roleCardsClaims, roleTitles } from "../contentClaims.ts";
import { contentFileSha256 } from "../contentHash.ts";
import { INVALID_FIXTURES_DIR, loadSharedInputs, parseRoleCards } from "../context.ts";
import { formatIssue, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const FILE = "content/roles/role-cards.json";
const RECORD_FILE = "content/roles/verification.json";
const shared = loadSharedInputs(ROOT);
const titles = roleTitles(shared.roles);
const base = JSON.parse(
  readFileSync(join(ROOT, INVALID_FIXTURES_DIR, "role-cards-verified", "role-cards.json"), "utf8"),
);
const ROLE_CARD_RULES = RULES.filter((r) => r.id.startsWith("role-cards"));

// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Doc = Record<string, any>;
// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Card = Record<string, any>;
const card = (d: Doc, id: string): Card => {
  const hit = d.roles.find((c: Card) => c.id === id);
  if (hit === undefined) throw new Error(`no card ${id}`);
  return hit;
};
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");

/** The line of `"id": "<id>"` in `text`. */
const idLine = (text: string, id: string) =>
  text.split("\n").findIndex((l) => l.includes(`"id": "${id}"`)) + 1;
/** The line of the first `"<key>":` after a card's id line (a card's own key). */
function keyLine(text: string, id: string, key: string): number {
  const lines = text.split("\n");
  for (let i = idLine(text, id); i < lines.length; i++) {
    if (new RegExp(`^\\s*"${key}"\\s*:`).test(lines[i] as string)) return i + 1;
  }
  throw new Error(`no ${key} after ${id}`);
}
/** The first line of `text` that holds the quoted needle. */
const lineOf = (text: string, needle: string) =>
  text.split("\n").findIndex((l) => l.includes(JSON.stringify(needle))) + 1;

interface Options {
  /** Default `draft`, so a row proves its own case and not the shipped gate. */
  status?: "draft" | "shipped";
  edit?: (d: Doc) => void;
  rawText?: (text: string) => string;
  /** A verification record built from the (edited) copy; `undefined` means no verification.json. */
  record?: (d: Doc, text: string) => unknown;
  /** Edits the shared source registry. */
  registry?: (entries: Doc[]) => Doc[];
}

function run(options: Options = {}) {
  const d = structuredClone(base) as Doc;
  d.status = options.status ?? "draft";
  options.edit?.(d);
  const serial = JSON.stringify(d, null, 2);
  const text = options.rawText?.(serial) ?? serial;
  const recordValue = options.record?.(d, text);
  const recordText =
    recordValue === undefined
      ? null
      : typeof recordValue === "string"
        ? recordValue
        : JSON.stringify(recordValue, null, 2);
  const roleCards = parseRoleCards(
    FILE,
    text,
    recordText === null ? null : { file: RECORD_FILE, text: recordText },
  );
  const registry = options.registry
    ? (options.registry(shared.registry as unknown as Doc[]) as unknown as typeof shared.registry)
    : shared.registry;
  const lines = runRules({ ...shared, registry, lessons: [], roleCards }, ROLE_CARD_RULES).map(
    formatIssue,
  );
  return { lines, text, recordText };
}

/** A valid record for the (edited) copy, as the verifier helper would write it. */
function goodRecord(d: Doc, over: Doc = {}) {
  const data = d as Parameters<typeof roleCardsClaims>[0];
  return {
    file: FILE,
    contentSha256: contentFileSha256("role-cards", data),
    author: d.author,
    verifier: "gsd-verifier/07-10",
    verifierModel: "claude-opus-5-5",
    verifiedAt: "2026-11-29T12:00:00Z",
    claims: roleCardsClaims(data, titles).map((c) => {
      const source = shared.registry.find((r) => r.id === c.sourceIds[0]);
      return {
        claimId: c.claimId,
        sourceId: c.sourceIds[0],
        url: source?.url,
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

  it("holds the 15 roles, the 8 senior ones with full cards, each id once", () => {
    const ids = shared.roles.map((r) => (r as { id: string }).id).sort();
    expect(base.roles.map((c: Card) => c.id).sort()).toEqual(ids);
    expect(
      base.roles
        .filter((c: Card) => c.tier === "senior")
        .map((c: Card) => c.id)
        .sort(),
    ).toEqual([...SENIOR_ROLE_IDS].sort());
  });
});

describe("role-cards", () => {
  it("names a card that research/roles.json does not hold", () => {
    const r = run({
      edit: (d) => {
        d.roles.push({
          id: "kit-man",
          tier: "supporting",
          group: "coaching-roles",
          shortTitle: "Kit Man",
          purpose: { notStated: true },
          reportsTo: { notStated: true },
        });
      },
    });
    expect(r.lines).toEqual([
      `${FILE}:${idLine(r.text, "kit-man")} role-cards: Role card “kit-man” is not in research/roles.json. Fix the id or add the role there first.`,
    ]);
  });

  it("wants every field of a senior card, as lines or as notStated", () => {
    for (const field of ["decisions", "responsibilities", "reports"]) {
      const r = run({
        edit: (d) => {
          delete card(d, "sporting-director")[field];
        },
      });
      expect(r.lines).toEqual([
        `${FILE}:${idLine(r.text, "sporting-director")} role-cards: Senior role card “sporting-director” is missing “${field}”. Fill it from a source, or write "Not stated in public job ads".`,
      ]);
    }
    const unstated = run({
      edit: (d) => {
        card(d, "sporting-director").decisions = [{ notStated: true }];
      },
    });
    expect(unstated.lines).toEqual([]);
  });

  it("wants a registry source on every stated or typical line, by id or by alias", () => {
    const unknown = run({
      edit: (d) => {
        card(d, "head-coach").responsibilities[1].sources = ["src-no-such-source"];
      },
    });
    expect(unknown.lines).toEqual([
      `${FILE}:${keyLine(unknown.text, "head-coach", "responsibilities")} role-cards: Role card “head-coach”, line “responsibilities”, has no source. Add a registry id.`,
    ]);
    const purpose = run({
      edit: (d) => {
        card(d, "chief-scout").purpose.sources = ["src-no-such-source"];
      },
    });
    expect(purpose.lines).toEqual([
      `${FILE}:${keyLine(purpose.text, "chief-scout", "purpose")} role-cards: Role card “chief-scout”, line “purpose”, has no source. Add a registry id.`,
    ]);
    const typical = run({
      edit: (d) => {
        card(d, "assistant-coach").reportsTo.sources = ["src-no-such-source"];
      },
    });
    expect(typical.lines).toEqual([
      `${FILE}:${keyLine(typical.text, "assistant-coach", "reportsTo")} role-cards: Role card “assistant-coach”, line “reportsTo”, has no source. Add a registry id.`,
    ]);
    const [alias] = Object.keys(shared.aliases.aliases);
    expect(alias).toBeDefined();
    expect(
      run({
        edit: (d) => {
          card(d, "head-coach").responsibilities[1].sources = [alias as string];
        },
      }).lines,
    ).toEqual([]);
  });

  it("reports an empty source list as the one schema line", () => {
    const r = run({
      edit: (d) => {
        card(d, "head-coach").purpose.sources = [];
      },
    });
    expect(r.lines).toEqual([
      `${FILE}:1 role-cards: ${FILE} does not match schemas/role-cards.schema.json: roles.1.purpose.sources: Too small: expected array to have >=1 items. Fix the file, then validate again.`,
    ]);
  });

  it("wants exactly one card for each role", () => {
    const missing = run({
      edit: (d) => {
        d.roles = d.roles.filter((c: Card) => c.id !== "data-engineer");
      },
    });
    expect(missing.lines).toEqual([
      `${FILE}:${lineOf(missing.text, "roles")} role-cards: Role cards list no card for “data-engineer”; every role in research/roles.json needs exactly one card.`,
    ]);
    const twice = run({
      edit: (d) => {
        d.roles.push(structuredClone(card(d, "chief-scout")));
      },
    });
    expect(twice.lines).toEqual([
      `${FILE}:${lineOf(twice.text, "roles")} role-cards: Role cards list “chief-scout” more than once; every role in research/roles.json needs exactly one card.`,
    ]);
    const both = run({
      edit: (d) => {
        d.roles = d.roles.filter((c: Card) => c.id !== "data-engineer");
        d.roles.push(structuredClone(card(d, "chief-scout")));
      },
    });
    expect(both.lines).toEqual([
      `${FILE}:${lineOf(both.text, "roles")} role-cards: Role cards list no card for “data-engineer” and “chief-scout” more than once; every role in research/roles.json needs exactly one card.`,
    ]);
  });

  it("wants the tier of a card to agree with the 8 senior roles", () => {
    const demoted = run({
      edit: (d) => {
        card(d, "club-ceo").tier = "supporting";
      },
    });
    expect(demoted.lines).toEqual([
      `${FILE}:${keyLine(demoted.text, "club-ceo", "tier")} role-cards: Role card “club-ceo” is marked supporting, but it is one of the 8 senior roles. Fix the tier.`,
    ]);
    const promoted = run({
      edit: (d) => {
        const c = card(d, "data-engineer");
        c.tier = "senior";
        c.responsibilities = [{ notStated: true }];
        c.reports = [];
        c.decisions = [{ notStated: true }];
      },
    });
    expect(promoted.lines).toEqual([
      `${FILE}:${keyLine(promoted.text, "data-engineer", "tier")} role-cards: Role card “data-engineer” is marked senior, but it is not one of the 8 senior roles. Fix the tier.`,
    ]);
  });

  it("wants a reporting line to point at a role card or the board", () => {
    const nowhere = run({
      edit: (d) => {
        card(d, "assistant-coach").reportsTo.to = "kit-man";
      },
    });
    expect(nowhere.lines).toContain(
      `${FILE}:${keyLine(nowhere.text, "assistant-coach", "reportsTo")} role-cards: Role card “assistant-coach” reports to “kit-man”, which is not another role card or “board”. Fix the id.`,
    );
    const self = run({
      edit: (d) => {
        card(d, "chief-scout").reportsTo.to = "chief-scout";
      },
    });
    expect(self.lines).toContain(
      `${FILE}:${keyLine(self.text, "chief-scout", "reportsTo")} role-cards: Role card “chief-scout” reports to “chief-scout”, which is not another role card or “board”. Fix the id.`,
    );
    expect(
      run({
        edit: (d) => {
          card(d, "club-ceo").reportsTo.to = "board";
        },
      }).lines,
    ).toEqual([]);
  });

  it("keeps who reports to a role in step with the cards' own reporting lines", () => {
    const extra = run({
      edit: (d) => {
        card(d, "head-coach").reports.push("chief-scout");
      },
    });
    expect(extra.lines).toEqual([
      `${FILE}:${keyLine(extra.text, "head-coach", "reports")} role-cards: Role card “head-coach” lists “chief-scout” under who reports to them, but the card of “chief-scout” does not report to “head-coach”. Fix the list.`,
    ]);
    const dropped = run({
      edit: (d) => {
        card(d, "head-of-recruitment").reports = [];
      },
    });
    expect(dropped.lines).toEqual([
      `${FILE}:${keyLine(dropped.text, "head-of-recruitment", "reports")} role-cards: Role card “head-of-recruitment” does not list “chief-scout” under who reports to them, but the card of “chief-scout” reports to “head-of-recruitment”. Add it to the list.`,
    ]);
  });

  it("limits the purpose to 30 words and a responsibility to 15", () => {
    const purpose = run({
      edit: (d) => {
        card(d, "head-coach").purpose.text = words(31);
      },
    });
    expect(purpose.lines).toEqual([
      `${FILE}:${keyLine(purpose.text, "head-coach", "purpose")} role-cards: Role card “head-coach”: the purpose has 31 words; keep it to 30.`,
    ]);
    const duty = run({
      edit: (d) => {
        card(d, "head-coach").responsibilities[0].text = words(16);
      },
    });
    expect(duty.lines).toEqual([
      `${FILE}:${keyLine(duty.text, "head-coach", "responsibilities")} role-cards: Role card “head-coach”: a responsibility has 16 words; keep it to 15.`,
    ]);
    expect(
      run({
        edit: (d) => {
          card(d, "head-coach").purpose.text = words(30);
          card(d, "head-coach").responsibilities[0].text = words(15);
        },
      }).lines,
    ).toEqual([]);
  });

  it("reports a file that breaks its schema as one line", () => {
    const group = run({
      edit: (d) => {
        card(d, "head-coach").group = "attacking-roles";
      },
    });
    expect(group.lines).toHaveLength(1);
    expect(group.lines[0]).toContain(
      `${FILE}:1 role-cards: ${FILE} does not match schemas/role-cards.schema.json: roles.1.group:`,
    );
    const broken = run({ rawText: (t) => t.slice(0, -5) });
    expect(broken.lines).toEqual([
      `${FILE}:1 role-cards: ${FILE} does not match schemas/role-cards.schema.json: it is not valid JSON. Fix the file, then validate again.`,
    ]);
    expect(only([...group.lines, ...broken.lines], "role-cards")).toBe(true);
  });
});

describe("role-cards-verified", () => {
  const problem = (what: string) =>
    `Role cards are marked shipped but ${what}. Run the role-cards verifier, then validate again.`;
  const shipped = (extra: Options = {}): Options => ({
    status: "shipped",
    record: (d) => goodRecord(d),
    ...extra,
  });

  it("accepts a shipped file with a current record from another verifier, and a status flip", () => {
    expect(run(shipped()).lines).toEqual([]);
    // The record was made for the draft; shipping it keeps the record valid (status is not hashed).
    const recordOfDraft = goodRecord({ ...structuredClone(base), status: "draft" } as Doc);
    expect(run(shipped({ record: () => recordOfDraft })).lines).toEqual([]);
  });

  it("prints nothing for a draft, with or without a record", () => {
    expect(run({ status: "draft", record: () => "{}" }).lines).toEqual([]);
    expect(run({ status: "draft" }).lines).toEqual([]);
  });

  it("refuses a shipped file with no record", () => {
    const r = run({ status: "shipped" });
    expect(r.lines).toEqual([
      `${FILE}:${lineOf(r.text, "status")} role-cards-verified: ${problem("have no verification.json")}`,
    ]);
  });

  it("wants a valid record", () => {
    const r = run(shipped({ record: () => "{}" }));
    expect(r.lines).toEqual([
      `${RECORD_FILE}:1 role-cards-verified: ${problem("their verification.json is not a valid record")}`,
    ]);
  });

  it("refuses a record dated in the future, or one whose sources were fetched after it (WR-C-02)", () => {
    const future = run(
      shipped({ record: (d) => goodRecord(d, { verifiedAt: "2099-01-01T00:00:00Z" }) }),
    );
    expect(future.lines).toEqual([
      `${RECORD_FILE}:${lineOf(future.recordText as string, "verifiedAt")} role-cards-verified: ${problem("verification.json is dated in the future")}`,
    ]);
    const early = run(
      shipped({ record: (d) => goodRecord(d, { verifiedAt: "2026-11-29T09:00:00Z" }) }),
    );
    expect(early.lines.length).toBeGreaterThan(0);
    for (const line of early.lines) {
      expect(line).toContain("was fetched after the verification was written");
    }
  });

  it("applies the 25-word excerpt cap to a record (WR-C-03)", () => {
    const r = run(
      shipped({
        record: (d) => {
          const rec = goodRecord(d);
          (rec.claims[0] as Doc).excerpt = Array.from({ length: 26 }, (_, i) => `w${i}`).join(" ");
          return rec;
        },
      }),
    );
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0]).toContain("role-cards-verified: The excerpt for");
    expect(r.lines[0]).toContain("has 26 words");
  });

  it("takes a claim nobody read, keeps the file from shipping, and wants a hand check for a robots-forbidden source (WR-C-01 follow-up)", () => {
    const notRead = run(
      shipped({
        record: (d) => {
          const rec = goodRecord(d);
          const c = rec.claims[0] as Doc;
          (rec.claims as Doc[])[0] = {
            claimId: c.claimId,
            sourceId: c.sourceId,
            url: c.url,
            read: "not-read",
            verdict: "unsupported",
          };
          return rec;
        },
      }),
    );
    expect(notRead.lines).toHaveLength(1);
    expect(notRead.lines[0]).toContain("role-cards-verified:");
    expect(notRead.lines[0]).toContain("that no verifier has read; a person must check");
    const first = goodRecord(structuredClone(base) as Doc).claims[0] as Doc;
    const forbidden = run({
      ...shipped(),
      registry: (entries) =>
        entries.map((e) =>
          e.id === first.sourceId
            ? { ...e, license: { ...e.license, automated_access: { value: "no", note: "test" } } }
            : e,
        ),
    });
    expect(forbidden.lines.some((l) => l.includes("whose terms forbid automated access"))).toBe(
      true,
    );
  });

  it("refuses a record by the file's own author", () => {
    const r = run(
      shipped({ record: (d) => goodRecord(d, { verifier: "gsd-executor/07-06-verify" }) }),
    );
    expect(r.lines).toEqual([
      `${RECORD_FILE}:${lineOf(r.recordText as string, "verifier")} role-cards-verified: ${problem("were verified by their own author")}`,
    ]);
    const same = run(shipped({ record: (d) => goodRecord(d, { verifier: d.author }) }));
    expect(same.lines).toHaveLength(1);
    expect(same.lines[0]).toContain(problem("were verified by their own author"));
  });

  it("refuses a stale hash, a model other than Opus and a record for another file", () => {
    const stale = run(
      shipped({
        record: (d) => goodRecord(d, { contentSha256: "b".repeat(64) }),
      }),
    );
    expect(stale.lines).toEqual([
      `${FILE}:${lineOf(stale.text, "status")} role-cards-verified: ${problem("changed after they were verified")}`,
    ]);
    const edited = run(
      shipped({
        edit: (d) => {
          card(d, "head-coach").purpose.text = "A different purpose line.";
        },
        record: () => goodRecord(base),
      }),
    );
    expect(edited.lines).toEqual([
      `${FILE}:${lineOf(edited.text, "status")} role-cards-verified: ${problem("changed after they were verified")}`,
    ]);
    const model = run(
      shipped({ record: (d) => goodRecord(d, { verifierModel: "claude-sonnet-5-5" }) }),
    );
    expect(model.lines).toEqual([
      `${RECORD_FILE}:${lineOf(model.recordText as string, "verifierModel")} role-cards-verified: ${problem("were not verified by Opus")}`,
    ]);
    const file = run(
      shipped({ record: (d) => goodRecord(d, { file: "content/placement/placement.json" }) }),
    );
    expect(file.lines).toEqual([
      `${RECORD_FILE}:${lineOf(file.recordText as string, "file")} role-cards-verified: ${problem("their verification.json is for “content/placement/placement.json”")}`,
    ]);
  });

  it("refuses a line claim that is not supported, a missing claim and a stale claim", () => {
    const unsupported = run(
      shipped({
        record: (d) => {
          const rec = goodRecord(d);
          (rec.claims[0] as Doc).verdict = "unsupported";
          return rec;
        },
      }),
    );
    expect(unsupported.lines).toEqual([
      `${RECORD_FILE}:${lineOf(unsupported.recordText as string, "sporting-director/purpose/1")} role-cards-verified: ${problem("have an unsupported claim “sporting-director/purpose/1”")}`,
    ]);
    const contested = run(
      shipped({
        record: (d) => {
          const rec = goodRecord(d);
          (rec.claims[0] as Doc).verdict = "contested";
          return rec;
        },
      }),
    );
    // A contested verdict on a plain line is also a binding problem, as for lessons: two lines.
    expect(contested.lines).toHaveLength(2);
    expect(contested.lines[0]).toBe(
      `${RECORD_FILE}:${lineOf(contested.recordText as string, "sporting-director/purpose/1")} role-cards-verified: ${problem("have a contested claim “sporting-director/purpose/1”")}`,
    );
    expect(only(contested.lines, "role-cards-verified")).toBe(true);
    const missing = run(
      shipped({
        record: (d) => {
          const rec = goodRecord(d);
          rec.claims = rec.claims.filter((c) => c.claimId !== "head-coach/purpose/1");
          return rec;
        },
      }),
    );
    expect(missing.lines).toEqual([
      `${FILE}:${keyLine(missing.text, "head-coach", "purpose")} role-cards-verified: ${problem("have an unverified claim “head-coach/purpose/1”")}`,
    ]);
    const stale = run(
      shipped({
        record: (d) => {
          const rec = goodRecord(d);
          rec.claims.push({ ...rec.claims[0], claimId: "removed-role/purpose/1" } as never);
          return rec;
        },
      }),
    );
    expect(stale.lines).toEqual([
      `${RECORD_FILE}:${lineOf(stale.recordText as string, "removed-role/purpose/1")} role-cards-verified: ${problem("have a stale claim “removed-role/purpose/1” in verification.json")}`,
    ]);
  });

  it("makes no claim for a notStated field, and one for each typical line", () => {
    const claims = roleCardsClaims(base, titles).map((c) => c.claimId);
    expect(claims).not.toContain("head-of-performance/reports-to/1");
    expect(claims).toContain("head-of-recruitment/reports-to/1");
    expect(claims).toContain("sporting-director/responsibilities/4");
    expect(claims).not.toContain("sporting-director/responsibilities/5");
  });

  it("binds each record claim to the claim's own source and URL", () => {
    const source = run(
      shipped({
        record: (d) => {
          const rec = goodRecord(d);
          (rec.claims[0] as Doc).sourceId = "src-espn-head-coach-vs-manager";
          (rec.claims[0] as Doc).url = shared.registry.find(
            (r) => r.id === "src-espn-head-coach-vs-manager",
          )?.url;
          return rec;
        },
      }),
    );
    expect(source.lines).toEqual([
      `${RECORD_FILE}:${lineOf(source.recordText as string, "sporting-director/purpose/1")} role-cards-verified: ${problem(
        "records source “src-espn-head-coach-vs-manager” for “sporting-director/purpose/1”, which cites “src-pl-sporting-directors-explained”",
      )}`,
    ]);
    const url = run(
      shipped({
        record: (d) => {
          const rec = goodRecord(d);
          (rec.claims[0] as Doc).url = "https://example.org/x";
          return rec;
        },
      }),
    );
    expect(url.lines).toEqual([
      `${RECORD_FILE}:${lineOf(url.recordText as string, "sporting-director/purpose/1")} role-cards-verified: ${problem(
        "records URL “https://example.org/x” for “sporting-director/purpose/1”, not the registry URL of “src-pl-sporting-directors-explained”",
      )}`,
    ]);
  });

  it("prints no line of the other rule", () => {
    const all = [
      run(shipped({ record: (d) => goodRecord(d, { verifier: d.author }) })).lines,
      run({ status: "shipped" }).lines,
    ].flat();
    expect(only(all, "role-cards-verified")).toBe(true);
  });
});
