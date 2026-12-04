// Coverage gate tests (COV-01..COV-03, ADR 0027). Small in-memory fixtures; no repo reads.
import { describe, expect, it } from "vitest";
import { type CheckOptions, runCheck } from "./check.ts";
import {
  type Atom,
  buildMatrix,
  type CoverageInput,
  type LessonFacts,
  phaseFromBranch,
} from "./model.ts";

function lesson(id: string, status = "shipped", competencies = ["c1"]): LessonFacts {
  return { id, status, competencies, hasPractice: true, hasAssessment: true };
}

function atom(over: Partial<Atom> = {}): Atom {
  return {
    id: "T05.1.1",
    phase: "20",
    track: 5,
    chapter: 1,
    atom: 1,
    title: "Third man",
    ledgerRows: ["R1"],
    concepts: [],
    competencies: ["c1"],
    newComponent: null,
    earlyThread: false,
    needsLocalData: false,
    deliverables: { lessons: ["l1"], components: [], missions: [] },
    ...over,
  };
}

function input(over: Partial<CoverageInput> = {}): CoverageInput {
  return {
    ledger: {
      schemaVersion: 1,
      briefFile: "brief.md",
      briefSha256: "abc",
      kickoffSource: "k",
      extractedAt: "2026-12-04T00:00:00Z",
      rows: [
        {
          id: "R1",
          section: "§7",
          paraphrase: "Third man runs",
          type: "topic",
          track: 5,
          origin: "brief",
        },
        {
          id: "R2",
          section: "§12",
          paraphrase: "Lessons pass gates",
          type: "process",
          track: null,
          origin: "brief",
        },
      ],
    },
    atoms: [atom()],
    phases: [
      { number: "9", title: "Coverage", kind: "platform", atom: null, requirements: ["COV-01"] },
      { number: "20", title: "T05.1.1 Third man", kind: "atom", atom: "T05.1.1", requirements: [] },
    ],
    requirements: [{ id: "COV-01", text: "Ledger", phase: "9" }],
    ownership: { R2: { req: "COV-01", phase: "9", status: "planned" } },
    waivers: [],
    lessons: new Map([["l1", lesson("l1")]]),
    shippedMissions: new Set(),
    currentPhase: null,
    whatsNewPhases: new Set(),
    ...over,
  };
}

const opts = (over: Partial<CheckOptions> = {}): CheckOptions => ({
  level: "push",
  baseLedger: null,
  baseMatrix: null,
  briefSha: null,
  onDisk: null,
  ...over,
});

describe("coverage matrix", () => {
  it("marks a topic row shipped only with a shipped lesson, practice and assessment", () => {
    expect(buildMatrix(input()).rows[0]?.status).toBe("shipped");
    const noQuiz = input({ lessons: new Map([["l1", { ...lesson("l1"), hasAssessment: false }]]) });
    expect(buildMatrix(noQuiz).rows[0]?.status).not.toBe("shipped");
    const draft = input({ lessons: new Map([["l1", lesson("l1", "draft")]]) });
    expect(buildMatrix(draft).rows[0]?.status).toBe("in-progress");
  });

  it("counts a shipped Watch Gym mission as the practice task", () => {
    const m = input({
      lessons: new Map([["l1", { ...lesson("l1"), hasPractice: false }]]),
      atoms: [atom({ deliverables: { lessons: ["l1"], components: [], missions: ["wg"] } })],
      shippedMissions: new Set(["wg"]),
    });
    expect(buildMatrix(m).rows[0]?.status).toBe("shipped");
  });
});

describe("coverage check, push level", () => {
  it("passes a complete fixture", () => {
    expect(runCheck(input(), opts()).failures).toEqual([]);
  });

  it("fails a row with no owner", () => {
    const r = runCheck(input({ ownership: {} }), opts());
    expect(r.failures.join("\n")).toMatch(/R2 has no requirement or phase/);
  });

  it("fails an unknown phase or requirement", () => {
    const r = runCheck(
      input({ ownership: { R2: { req: "NOPE-1", phase: "99", status: "planned" } } }),
      opts(),
    );
    expect(r.failures.join("\n")).toMatch(/unknown requirement NOPE-1/);
    expect(r.failures.join("\n")).toMatch(/unknown phase 99/);
  });

  it("fails when a row leaves the ledger without a waiver, passes with one", () => {
    const base = input().ledger;
    const shrunk = input();
    shrunk.ledger = { ...shrunk.ledger, rows: shrunk.ledger.rows.slice(0, 1) };
    expect(runCheck(shrunk, opts({ baseLedger: base })).failures.join("\n")).toMatch(
      /R2 left the ledger/,
    );
    const waived = {
      ...shrunk,
      waivers: [{ row: "R2", adr: "docs/decisions/0099-drop-r2.md", approvedOn: "2026-12-05" }],
    };
    expect(runCheck(waived, opts({ baseLedger: base })).failures).toEqual([]);
  });

  it("fails when a row shipped on the base regresses", () => {
    const baseMatrix = buildMatrix(input());
    const later = input({ lessons: new Map([["l1", lesson("l1", "draft")]]) });
    expect(runCheck(later, opts({ baseMatrix })).failures.join("\n")).toMatch(
      /R1 was shipped on the base ref/,
    );
  });

  it("fails on a changed brief and skips without one", () => {
    expect(runCheck(input(), opts({ briefSha: "different" })).failures.join("\n")).toMatch(
      /brief changed/,
    );
    expect(runCheck(input(), opts({ briefSha: null })).notes.join("\n")).toMatch(
      /brief hash check skipped/,
    );
  });

  it("fails a stale generated matrix", () => {
    expect(runCheck(input(), opts({ onDisk: { json: "{}", md: "" } })).failures.join("\n")).toMatch(
      /stale/,
    );
  });

  it("only notes unshipped rows of the current phase", () => {
    const r = runCheck(input({ currentPhase: "9" }), opts());
    expect(r.failures).toEqual([]);
    expect(r.notes.join("\n")).toMatch(/phase 9: 1 of 1 owned rows not shipped/);
  });
});

describe("coverage check, ship level", () => {
  it("fails unshipped rows owned by the current phase", () => {
    const r = runCheck(input({ currentPhase: "9" }), opts({ level: "ship" }));
    expect(r.failures.join("\n")).toMatch(/R2 \(phase 9\) is planned/);
  });

  it("fails a competency with no shipped lesson, practice and assessment", () => {
    const i = input({ currentPhase: "20", atoms: [atom({ competencies: ["c1", "c2"] })] });
    expect(runCheck(i, opts({ level: "ship" })).failures.join("\n")).toMatch(/competency c2/);
  });

  it("passes a shipped atom phase that has a What's new entry", () => {
    const i = input({ currentPhase: "20", whatsNewPhases: new Set(["20"]) });
    expect(runCheck(i, opts({ level: "ship" })).failures).toEqual([]);
  });

  it("fails a phase that ships rows with no What's new entry carrying its phase (FEED-01)", () => {
    const missing = runCheck(input({ currentPhase: "20" }), opts({ level: "ship" }));
    expect(missing.failures.join("\n")).toMatch(
      /phase 20 ships rows but content\/whats-new\.json has no entry with "phase": "20"/,
    );
    const other = input({ currentPhase: "20", whatsNewPhases: new Set(["19", "21"]) });
    expect(runCheck(other, opts({ level: "ship" })).failures.join("\n")).toMatch(/phase 20 ships/);
  });

  it("does not ask for an entry at push level, or for a phase that ships no rows", () => {
    expect(runCheck(input({ currentPhase: "20" }), opts()).failures).toEqual([]);
    const none = input({ currentPhase: "20", lessons: new Map([["l1", lesson("l1", "draft")]]) });
    const failures = runCheck(none, opts({ level: "ship" })).failures.join("\n");
    expect(failures).not.toMatch(/whats-new/);
  });
});

describe("phaseFromBranch", () => {
  it("reads integer and decimal phase branches", () => {
    expect(phaseFromBranch("gsd/phase-09-coverage-ledger-and-gate")).toBe("9");
    expect(phaseFromBranch("gsd/phase-08.1-offside")).toBe("8.1");
    expect(phaseFromBranch("main")).toBeNull();
  });
});
