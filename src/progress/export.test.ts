// @vitest-environment node
// Export and import (PROG-01, D-04, T-06-09, T-06-10): a round trip keeps every table, and a broken
// or hostile file is refused with a named reason before anything is written.
import "./filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { TABLE_NAMES } from "./db.ts";
import {
  applyImport,
  exportProgress,
  isRestorable,
  MAX_IMPORT_BYTES,
  type ParsedImport,
  parseImport,
} from "./export.ts";
import { EXPORT_TABLES, type ProgressExportFile } from "./schema.ts";
import { memoryStore, type ProgressStore, type TableRows } from "./store.ts";
import { recordStudyUnit } from "./studyDays.ts";
import { testStore } from "./testing.ts";

const AT = "2026-03-02T10:00:00.000Z";

/** One valid row for each of the eight tables. */
const ROWS: { [K in keyof TableRows]: TableRows[K] } = {
  settings: { key: "focus", value: true },
  lessonProgress: {
    lessonId: "fx-pitch-tools",
    lessonVersion: 1,
    stepId: "see-the-pitch",
    stage: "see",
    doneStepIds: ["hook-the-grid"],
    startedAt: AT,
    updatedAt: AT,
  },
  cards: {
    cardId: "fx-pitch-tools/q1",
    lessonId: "fx-pitch-tools",
    itemId: "q1",
    itemType: "choice",
    track: "fx-track",
    chapter: "fx-chapter",
    skills: ["pitch-sizes"],
    modelVersion: "FSRS-6",
    dueDay: "2026-03-04",
    fsrs: {
      stability: 2.3,
      difficulty: 5.1,
      state: 2,
      scheduleStatus: "review",
      dueAt: "2026-03-04T12:00:00.000Z",
      lastReviewAt: AT,
      reps: 1,
      lapses: 0,
      scheduledDays: 2,
      learningStep: 0,
    },
  },
  reviewLogs: {
    cardId: "fx-pitch-tools/q1",
    modelVersion: "FSRS-6",
    rating: 3,
    reviewedAt: AT,
    learnerDay: "2026-03-02",
    shown: false,
    revlog: {
      stability: 0,
      difficulty: 0,
      dueAt: AT,
      lastReviewAt: null,
      reviewTime: AT,
      scheduleStatus: "new",
      rating: 3,
      state: 0,
      scheduledDays: 0,
      learningStep: 0,
    },
  },
  attempts: {
    kind: "quiz",
    lessonId: "fx-pitch-tools",
    skills: ["pitch-sizes", "goal-width"],
    correct: true,
    ms: 4200,
    at: AT,
  },
  studyDays: { day: "2026-03-02", units: 3, minutes: 6, lowEnergy: false },
  notes: { lessonId: "fx-pitch-tools", createdAt: AT, text: "Check the touchline width." },
  feedback: {
    createdAt: AT,
    route: "/learn/fx-pitch-tools",
    focus: false,
    theme: "light",
    viewportWidth: 1024,
    appVersion: "0.0.0",
    note: "Which line is the goal line?",
  },
};

/** Dexie writes the generated id back onto the object it was given, so every write gets a copy. */
async function fill(store: ProgressStore): Promise<void> {
  const copy = <T>(row: T): T => structuredClone(row);
  await store.settings.put(copy(ROWS.settings));
  await store.lessonProgress.put(copy(ROWS.lessonProgress));
  await store.cards.put(copy(ROWS.cards));
  await store.reviewLogs.add(copy(ROWS.reviewLogs));
  await store.attempts.add(copy(ROWS.attempts));
  await store.studyDays.put(copy(ROWS.studyDays));
  await store.notes.add(copy(ROWS.notes));
  await store.feedback.add(copy(ROWS.feedback));
}

async function snapshot(store: ProgressStore): Promise<Record<string, unknown[]>> {
  const out: Record<string, unknown[]> = {};
  for (const name of EXPORT_TABLES) out[name] = await store[name].toArray();
  return out;
}

/** The file the learner would pick: serialised, then read back as a Blob-like. */
function pick(file: unknown): { size: number; text: () => Promise<string> } {
  const text = typeof file === "string" ? file : JSON.stringify(file);
  return { size: new TextEncoder().encode(text).length, text: async () => text };
}

function accepted(result: ParsedImport) {
  if (!result.ok) throw new Error(`expected an accepted import, got ${JSON.stringify(result)}`);
  return result;
}

describe("export tables", () => {
  it("the export table list is the database table list", () => {
    expect([...EXPORT_TABLES]).toEqual(TABLE_NAMES);
  });
});

describe("isRestorable (WR-A03)", () => {
  it("is true for a real export and false for one the importer would refuse", async () => {
    const source = await testStore();
    await fill(source);
    const file = await exportProgress({ store: source });
    expect(isRestorable(file)).toBe(true);
    const broken = structuredClone(file);
    const attempts = broken.data.data.find((entry) => entry.tableName === "attempts");
    (attempts?.rows[0] as { ms: number }).ms = Number.NaN;
    expect(isRestorable(JSON.parse(JSON.stringify(broken)))).toBe(false);
  });
});

describe("export then import", () => {
  it("round trip: every table equals the original and auto-increment continues", async () => {
    const source = await testStore();
    await fill(source);
    const file = await exportProgress({ store: source });
    expect(file.formatName).toBe("dexie");
    expect(file.meta).toMatchObject({ format: "tnk-progress", exportSchemaVersion: 1 });
    expect(file.meta.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

    const parsed = accepted(await parseImport(pick(file)));
    expect(parsed.counts).toEqual({ lessons: 1, cards: 1, notes: 1, feedback: 1 });

    const target = await testStore();
    await applyImport(parsed.data, target);
    const before = await snapshot(source);
    const after = await snapshot(target);
    expect(after).toEqual(before);
    expect(after.attempts).toHaveLength(1);

    // The next generated id is above the highest imported id.
    const nextId = await target.attempts.add({
      ...structuredClone(ROWS.attempts),
      at: "2026-03-03T10:00:00.000Z",
    });
    expect(nextId).toBe(2);
  });

  it("the memory store exports and imports the same file", async () => {
    const memory = memoryStore();
    await fill(memory);
    const file = await exportProgress({ store: memory });
    const parsed = accepted(await parseImport(pick(file)));
    const target = await testStore();
    await applyImport(parsed.data, target);
    expect(await snapshot(target)).toEqual(await snapshot(memory));

    const other = memoryStore();
    await other.notes.add({ ...structuredClone(ROWS.notes), text: "old" });
    await applyImport(parsed.data, other);
    expect(await snapshot(other)).toEqual(await snapshot(memory));
  });

  it("an import replaces what was stored, it does not merge", async () => {
    const source = await testStore();
    await fill(source);
    const parsed = accepted(await parseImport(pick(await exportProgress({ store: source }))));
    const target = await testStore();
    await target.notes.add({ ...structuredClone(ROWS.notes), text: "only here" });
    await target.settings.put({ key: "captions", value: false });
    await applyImport(parsed.data, target);
    expect((await target.notes.toArray()).map((n) => n.text)).toEqual([
      "Check the touchline width.",
    ]);
    expect(await target.settings.get("captions")).toBeUndefined();
  });

  it("stampLastExport writes the export time into the file's settings only on request", async () => {
    const source = await testStore();
    await fill(source);
    const plain = await exportProgress({ store: source });
    const stamped = await exportProgress({ store: source, stampLastExport: true });
    const rowsOf = (file: ProgressExportFile) =>
      file.data.data.find((entry) => entry.tableName === "settings")?.rows ?? [];
    expect(rowsOf(plain).some((row) => row.key === "lastExportAt")).toBe(false);
    expect(rowsOf(stamped)).toContainEqual({ key: "lastExportAt", value: stamped.meta.exportedAt });
    expect(await source.settings.get("lastExportAt")).toBeUndefined();
  });

  it("stays readable by Dexie tooling: top-level dexie format with an extra meta key", async () => {
    const source = await testStore();
    await fill(source);
    const file = await exportProgress({ store: source });
    expect(Object.keys(file)).toEqual(["formatName", "formatVersion", "meta", "data"]);
    expect(file.data.databaseName).toBe("tnk");
    expect(file.data.tables.map((t) => t.name)).toEqual(TABLE_NAMES);
  });
});

describe("placement and goals rows (D-24, D-29)", () => {
  const placementAttempt = {
    kind: "placement" as const,
    itemId: "pitch-dimensions-1",
    chunkId: "the-game" as const,
    concept: "pitch-dimensions",
    skills: ["pitch-dimensions"],
    correct: true,
    confidence: "sure" as const,
    notSureYet: false,
    ms: 5200,
    choiceId: "b",
    at: AT,
  };
  const placementRow = {
    key: "placement" as const,
    value: {
      version: 1 as const,
      parts: {
        "the-game": { status: "finished" as const, attemptNo: 1, startedAt: AT, finishedAt: AT },
      },
      latest: {
        "pitch-dimensions-1": { cell: "S" as const, choiceId: "b", answeredAt: AT, attemptNo: 1 },
      },
      overrides: { "half-spaces": "new" as const },
      pfsa: { asked: true as const, courses: ["intro-to-football-analytics"] },
    },
  };
  const goalsRow = {
    key: "goals" as const,
    value: {
      version: 1 as const,
      primaryRole: "sporting-director",
      secondRole: "head-of-recruitment",
      why: "I want to build a squad with a plan.",
      plan: { when: "after dinner", action: "open-short-session" as const },
    },
  };

  it("one placement attempt, a placement row and a goals row import back equal", async () => {
    const source = await testStore();
    await fill(source);
    await source.attempts.add(structuredClone(placementAttempt));
    await source.settings.put(structuredClone(placementRow));
    await source.settings.put(structuredClone(goalsRow));
    await source.settings.put({ key: "lastUnit", value: { kind: "placement", day: "2026-03-02" } });

    const file = await exportProgress({ store: source });
    expect(file.meta.exportSchemaVersion).toBe(1);
    const parsed = accepted(await parseImport(pick(file)));
    const target = await testStore();
    await applyImport(parsed.data, target);

    expect(await snapshot(target)).toEqual(await snapshot(source));
    expect(await target.settings.get("placement")).toEqual(placementRow);
    expect(await target.settings.get("goals")).toEqual(goalsRow);
    expect((await target.attempts.toArray()).map((row) => row.kind)).toContain("placement");
  });

  it("a chapterEnds row imports back equal and a forged one is damaged (08-05, T-08-10)", async () => {
    const chapterEndsRow = {
      key: "chapterEnds" as const,
      value: { version: 1 as const, done: { "laws-of-the-game": AT } },
    };
    const source = await testStore();
    await fill(source);
    await source.settings.put(structuredClone(chapterEndsRow));
    const file = await exportProgress({ store: source });
    const parsed = accepted(await parseImport(pick(file)));
    const target = await testStore();
    await applyImport(parsed.data, target);
    expect(await target.settings.get("chapterEnds")).toEqual(chapterEndsRow);
    expect(await snapshot(target)).toEqual(await snapshot(source));

    const forged = structuredClone(file);
    const settings = forged.data.data.find((entry) => entry.tableName === "settings");
    (settings as { rows: unknown[] }).rows.push({
      key: "chapterEnds",
      value: { version: 1, done: { "Not Kebab": AT } },
    });
    expect(await parseImport(pick(forged))).toMatchObject({
      ok: false,
      reason: "damaged",
      table: "settings",
    });
  });

  it("a watch-gym and then a chapter-end unit survive export and import (08-05)", async () => {
    for (const kind of ["watch-gym", "chapter-end"] as const) {
      const source = await testStore();
      await fill(source);
      await recordStudyUnit(kind, 30_000, source);
      const file = await exportProgress({ store: source });
      const parsed = accepted(await parseImport(pick(file)));
      const target = await testStore();
      await applyImport(parsed.data, target);
      expect(await snapshot(target)).toEqual(await snapshot(source));
      expect((await target.settings.get("lastUnit"))?.value).toMatchObject({ kind });
    }
  });

  it("a profile exported before Phase 7 still imports unchanged", async () => {
    const text = readFileSync("tests/walker/profiles/all-done.json", "utf8");
    const parsed = accepted(await parseImport(pick(text)));
    expect(parsed.data.meta.exportSchemaVersion).toBe(1);
    const target = await testStore();
    await applyImport(parsed.data, target);
    expect(await target.settings.get("placement")).toBeUndefined();
    expect(await target.settings.get("goals")).toBeUndefined();
    expect((await target.lessonProgress.toArray()).length).toBeGreaterThan(0);
  });

  it("a forged placement row is damaged and writes nothing", async () => {
    const source = await testStore();
    await fill(source);
    const file = structuredClone(await exportProgress({ store: source }));
    const settings = file.data.data.find((entry) => entry.tableName === "settings");
    (settings as { rows: unknown[] }).rows.push({
      key: "placement",
      value: { ...placementRow.value, parts: { coaching: { status: "finished", attemptNo: 1 } } },
    });
    expect(await parseImport(pick(file))).toMatchObject({
      ok: false,
      reason: "damaged",
      table: "settings",
    });
  });
});

describe("a file that cannot be imported writes nothing", () => {
  async function stored() {
    const target = await testStore();
    await target.notes.add({ ...structuredClone(ROWS.notes), text: "keep me" });
    return target;
  }

  async function goodFile(): Promise<ProgressExportFile> {
    const source = await testStore();
    await fill(source);
    return structuredClone(await exportProgress({ store: source }));
  }

  it("a newer exportSchemaVersion is refused as newer", async () => {
    const file = await goodFile();
    (file.meta as { exportSchemaVersion: number }).exportSchemaVersion = 2;
    const target = await stored();
    expect(await parseImport(pick(file))).toEqual({ ok: false, reason: "newer" });
    expect((await target.notes.toArray()).map((n) => n.text)).toEqual(["keep me"]);
  });

  it("an attempts row with an unknown key is damaged, named by table, and nothing changes", async () => {
    const file = await goodFile();
    const attempts = file.data.data.find((entry) => entry.tableName === "attempts");
    (attempts?.rows[0] as Record<string, unknown>).streakDays = 4;
    const target = await stored();
    const result = await parseImport(pick(file));
    expect(result).toMatchObject({ ok: false, reason: "damaged", table: "attempts" });
    if (!result.ok && result.reason === "damaged") {
      expect(result.issue).toContain("streakDays");
      expect(result.issue).toContain("row 1");
    }
    expect((await target.notes.toArray()).map((n) => n.text)).toEqual(["keep me"]);
  });

  it("plain text and other JSON are not an export", async () => {
    expect(await parseImport(pick("this is not json"))).toEqual({
      ok: false,
      reason: "not-export",
    });
    expect(await parseImport(pick([1, 2, 3]))).toEqual({ ok: false, reason: "not-export" });
    expect(await parseImport(pick({ formatName: "dexie", data: {} }))).toEqual({
      ok: false,
      reason: "not-export",
    });
    const file = await goodFile();
    (file.meta as { format: string }).format = "other";
    expect(await parseImport(pick(file))).toEqual({ ok: false, reason: "not-export" });
  });

  it("an unknown extra table is damaged", async () => {
    const file = await goodFile();
    (file.data.data as unknown[]).push({ tableName: "evil", inbound: true, rows: [] });
    const result = await parseImport(pick(file));
    expect(result).toMatchObject({ ok: false, reason: "damaged" });
  });

  it("a table that appears twice is damaged", async () => {
    const file = await goodFile();
    const notes = file.data.data.find((entry) => entry.tableName === "notes");
    (file.data.data as unknown[]).push(structuredClone(notes));
    expect(await parseImport(pick(file))).toMatchObject({ ok: false, reason: "damaged" });
  });

  it("a prototype key in a row is damaged", async () => {
    const file = await goodFile();
    const text = JSON.stringify(file).replace(
      '{"key":"focus","value":true}',
      '{"key":"focus","value":true,"__proto__":{"polluted":1}}',
    );
    const result = await parseImport(pick(text));
    expect(result).toMatchObject({ ok: false, reason: "damaged", table: "settings" });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("a settings value of the wrong type names the settings table", async () => {
    const file = await goodFile();
    const settings = file.data.data.find((entry) => entry.tableName === "settings");
    (settings?.rows as unknown[])[0] = { key: "focus", value: "yes" };
    const result = await parseImport(pick(file));
    expect(result).toMatchObject({ ok: false, reason: "damaged", table: "settings" });
  });

  it("more than 100,000 rows in one table is damaged", async () => {
    const file = await goodFile();
    const days = Array.from({ length: 100_001 }, () => ROWS.studyDays);
    const entry = file.data.data.find((e) => e.tableName === "studyDays");
    (entry as { rows: unknown[] }).rows = days;
    expect(await parseImport(pick(file))).toMatchObject({
      ok: false,
      reason: "damaged",
      table: "studyDays",
    });
  });

  it("a file over 20 MB is refused before it is read", async () => {
    const text = vi.fn(async () => "{}");
    const result = await parseImport({ size: MAX_IMPORT_BYTES + 1, text });
    expect(result).toEqual({ ok: false, reason: "not-export" });
    expect(text).not.toHaveBeenCalled();
    expect(MAX_IMPORT_BYTES).toBe(20 * 1024 * 1024);
  });

  it("a row carrying a $types annotation validates after it is stripped", async () => {
    const source = await testStore();
    await fill(source);
    // The Dexie exporter writes this annotation on rows with arrays; a plain file may carry it too.
    const file = await exportProgress({ store: source });
    const text = JSON.stringify(file).replace(
      '"skills":["pitch-sizes","goal-width"]',
      '"skills":["pitch-sizes","goal-width"],"$types":{"skills":"arrayNonindexKeys"}',
    );
    expect(text).toContain("$types");
    const parsed = accepted(await parseImport(pick(text)));
    const attempts = parsed.data.data.data.find((e) => e.tableName === "attempts");
    expect(attempts?.rows[0]).not.toHaveProperty("$types");
    const target = await testStore();
    await applyImport(parsed.data, target);
    expect((await target.attempts.toArray())[0]).toMatchObject({
      skills: ["pitch-sizes", "goal-width"],
    });
  });
});

describe("what the writer receives", () => {
  it("the table list and schema strings come from this build, not from the file", async () => {
    const source = await testStore();
    await fill(source);
    const file = await exportProgress({ store: source });
    const hostile = structuredClone(file);
    hostile.data.tables = [{ name: "attempts", schema: "evil,*everything", rowCount: 999_999 }];
    const parsed = accepted(await parseImport(pick(hostile)));
    const target = await testStore();
    await applyImport(parsed.data, target);
    expect(await snapshot(target)).toEqual(await snapshot(source));
  });
});
