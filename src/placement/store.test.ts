// @vitest-environment node
// Placement storage on a real Dexie store over fake-indexeddb: one transaction per answer, no card,
// whole-millisecond times, the rebuild of a damaged row, resume and retake, and the part-id parity
// between the stored shape (07-03) and the content schema (07-02).
import { afterEach, describe, expect, it } from "vitest";
import { setNowForWalker } from "../progress/clock.ts";
import { PLACEMENT_PART_IDS } from "../progress/schema.ts";
import type { ProgressStore } from "../progress/store.ts";
import { testStore } from "../progress/testing.ts";
import { PART_IDS } from "../schemas/placement.ts";
import { conceptStates, nextUnanswered } from "./state.ts";
import {
  clearOverride,
  finishPlacementPart,
  type PlacementAnswer,
  readPlacement,
  rebuildPlacement,
  recordPlacementAnswer,
  savePfsa,
  setOverride,
  skipPfsa,
  writePlacement,
} from "./store.ts";

afterEach(() => setNowForWalker(null));

const PART = {
  id: "the-game" as const,
  items: ["q1", "q2", "q3", "q4", "q5", "q6"].map((id) => ({ id })),
};

function answer(n: number, extra: Partial<PlacementAnswer> = {}): PlacementAnswer {
  return {
    partId: "the-game",
    itemId: `q${n}`,
    concept: n <= 2 ? "pitch-dimensions" : "offside-position",
    choiceId: "b",
    correct: true,
    confidence: "sure",
    notSureYet: false,
    ms: 1234.6,
    ...extra,
  };
}

async function sixAnswers(store: ProgressStore): Promise<void> {
  for (let n = 1; n <= 6; n += 1) {
    expect(await recordPlacementAnswer(answer(n), store)).toEqual({ ok: true });
  }
}

describe("part-id parity (D-24)", () => {
  it("PLACEMENT_PART_IDS of the stored shape equals PART_IDS of the content schema, in order", () => {
    expect([...PLACEMENT_PART_IDS]).toEqual([...PART_IDS]);
  });
});

describe("recordPlacementAnswer", () => {
  it("writes one attempt of kind placement, the placement row and the study day together", async () => {
    setNowForWalker(new Date("2026-11-29T09:00:00.000Z"));
    const store = await testStore();
    expect(await recordPlacementAnswer(answer(1), store)).toEqual({ ok: true });

    const attempts = await store.attempts.toArray();
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      kind: "placement",
      itemId: "q1",
      chunkId: "the-game",
      concept: "pitch-dimensions",
      skills: ["pitch-dimensions"],
      choiceId: "b",
      correct: true,
      confidence: "sure",
      notSureYet: false,
      at: "2026-11-29T09:00:00.000Z",
    });
    const row = await store.settings.get("placement");
    expect(row).toMatchObject({
      key: "placement",
      value: {
        version: 1,
        parts: { "the-game": { status: "in-progress", attemptNo: 1 } },
        latest: { q1: { cell: "S", choiceId: "b", attemptNo: 1 } },
      },
    });
    expect(await store.studyDays.get("2026-11-29")).toMatchObject({ units: 1 });
    expect(await store.settings.get("lastUnit")).toMatchObject({
      value: { kind: "placement", day: "2026-11-29" },
    });
  });

  it("stores the time as a whole number of milliseconds, never negative", async () => {
    const store = await testStore();
    await recordPlacementAnswer(answer(1, { ms: 1234.6 }), store);
    await recordPlacementAnswer(answer(2, { ms: -5 }), store);
    await recordPlacementAnswer(answer(3, { ms: Number.NaN }), store);
    const times = (await store.attempts.toArray()).map((row) => row.ms);
    expect(times).toEqual([1235, 0, 0]);
    expect(times.every(Number.isInteger)).toBe(true);
  });

  it("Not sure yet is stored as not correct, with no confidence and no choice", async () => {
    const store = await testStore();
    await recordPlacementAnswer(
      answer(1, { notSureYet: true, correct: true, confidence: "sure", choiceId: "b" }),
      store,
    );
    const [row] = await store.attempts.toArray();
    expect(row).toMatchObject({ correct: false, confidence: null, notSureYet: true });
    expect(row).not.toHaveProperty("choiceId");
    const placement = await readPlacement(store);
    expect(placement.latest.q1).toMatchObject({ cell: "N" });
    expect(placement.latest.q1).not.toHaveProperty("choiceId");
  });

  it("never writes a card: no cards row exists after a full part (D-22)", async () => {
    const store = await testStore();
    await sixAnswers(store);
    expect(await store.cards.count()).toBe(0);
    expect(await store.reviewLogs.count()).toBe(0);
    expect(await store.attempts.count()).toBe(6);
  });

  it("is all or nothing: a store that fails mid-write leaves nothing behind", async () => {
    const store = await testStore();
    const broken: ProgressStore = {
      ...store,
      transaction: (fn) =>
        store.transaction(async (tx) => {
          await fn(tx);
          throw new Error("disk full");
        }),
    };
    expect(await recordPlacementAnswer(answer(1), broken)).toEqual({ ok: false });
    expect(await store.attempts.count()).toBe(0);
    expect(await store.settings.get("placement")).toBeUndefined();
    expect(await store.studyDays.count()).toBe(0);
  });

  it("answers the same item again in a later attempt: the newest wins, older rows stay (D-23)", async () => {
    const store = await testStore();
    await sixAnswers(store);
    expect(await finishPlacementPart("the-game", store)).toEqual({ ok: true });
    await recordPlacementAnswer(
      answer(1, { correct: false, confidence: "guess", choiceId: "a" }),
      store,
    );
    const value = await readPlacement(store);
    expect(value.parts["the-game"]).toMatchObject({ status: "in-progress", attemptNo: 2 });
    expect(value.latest.q1).toMatchObject({ cell: "W", attemptNo: 2, choiceId: "a" });
    expect(value.latest.q2).toMatchObject({ cell: "S", attemptNo: 1 });
    expect(await store.attempts.count()).toBe(7);
    expect(nextUnanswered(value, PART)).toBe(1);
  });
});

describe("resume and finish", () => {
  it("three answered resume at the fourth question; finishing closes the part once", async () => {
    setNowForWalker(new Date("2026-11-29T09:00:00.000Z"));
    const store = await testStore();
    for (let n = 1; n <= 3; n += 1) await recordPlacementAnswer(answer(n), store);
    expect(nextUnanswered(await readPlacement(store), PART)).toBe(3);

    for (let n = 4; n <= 6; n += 1) await recordPlacementAnswer(answer(n), store);
    expect(nextUnanswered(await readPlacement(store), PART)).toBeNull();
    setNowForWalker(new Date("2026-11-29T09:10:00.000Z"));
    expect(await finishPlacementPart("the-game", store)).toEqual({ ok: true });
    const done = await readPlacement(store);
    expect(done.parts["the-game"]).toMatchObject({
      status: "finished",
      attemptNo: 1,
      finishedAt: "2026-11-29T09:10:00.000Z",
    });
    expect(await finishPlacementPart("the-game", store)).toEqual({ ok: true });
    expect((await readPlacement(store)).parts["the-game"]?.attemptNo).toBe(1);
  });
});

describe("readPlacement", () => {
  it("an empty store is the empty value and writes nothing", async () => {
    const store = await testStore();
    expect(await readPlacement(store)).toEqual({
      version: 1,
      parts: {},
      latest: {},
      overrides: {},
    });
    expect(await store.settings.get("placement")).toBeUndefined();
  });

  it("a row that fails its schema is rebuilt from the attempts log and written back (E7 error)", async () => {
    const store = await testStore();
    await sixAnswers(store);
    await store.settings.put({ key: "placement", value: { version: 9 } } as never);
    const value = await readPlacement(store);
    expect(Object.keys(value.latest).sort()).toEqual(["q1", "q2", "q3", "q4", "q5", "q6"]);
    expect(value.parts["the-game"]).toMatchObject({ status: "finished", attemptNo: 1 });
    expect(await store.settings.get("placement")).toMatchObject({ key: "placement", value });
  });

  it("a store that cannot be read is the empty value, never an error", async () => {
    const store = await testStore();
    const unreadable = {
      ...store,
      settings: { ...store.settings, get: () => Promise.reject(new Error("x")) },
    };
    expect(await readPlacement(unreadable)).toEqual({
      version: 1,
      parts: {},
      latest: {},
      overrides: {},
    });
  });
});

describe("rebuildPlacement", () => {
  it("counts a second row of an item as attempt 2 and keeps the later cell", async () => {
    const store = await testStore();
    setNowForWalker(new Date("2026-11-29T09:00:00.000Z"));
    await recordPlacementAnswer(answer(1), store);
    setNowForWalker(new Date("2026-11-29T10:00:00.000Z"));
    await recordPlacementAnswer(answer(1, { correct: false, confidence: "guess" }), store);
    const value = rebuildPlacement(await store.attempts.toArray());
    expect(value.latest.q1).toMatchObject({ cell: "W", attemptNo: 2 });
    expect(value.parts["the-game"]).toMatchObject({ status: "in-progress", attemptNo: 2 });
  });

  it("an empty log is the empty value", () => {
    expect(rebuildPlacement([])).toEqual({ version: 1, parts: {}, latest: {}, overrides: {} });
  });
});

describe("writePlacement", () => {
  it("refuses a value the schema rejects and writes a valid one", async () => {
    const store = await testStore();
    expect(
      await writePlacement(
        { version: 1, parts: {}, latest: {}, overrides: { Bad: "known" } },
        store,
      ),
    ).toBe(false);
    expect(await writePlacement({ version: 1, parts: {}, latest: {}, overrides: {} }, store)).toBe(
      true,
    );
  });
});

describe("setOverride and clearOverride (D-21)", () => {
  const ITEMS = [
    { id: "q1", concept: "pitch-dimensions" },
    { id: "q2", concept: "pitch-dimensions" },
  ];

  it("the derived state follows the override and returns after clearing, keeping every answer", async () => {
    const store = await testStore();
    await recordPlacementAnswer(answer(1, { correct: false, confidence: "guess" }), store);
    await recordPlacementAnswer(answer(2, { correct: false, confidence: "guess" }), store);
    const before = await readPlacement(store);
    expect(conceptStates(before, ITEMS)["pitch-dimensions"]).toMatchObject({
      state: "new",
      overridden: false,
    });

    expect(await setOverride("pitch-dimensions", "known", store)).toEqual({ ok: true });
    const set = await readPlacement(store);
    expect(set.overrides).toEqual({ "pitch-dimensions": "known" });
    expect(conceptStates(set, ITEMS)["pitch-dimensions"]).toMatchObject({
      state: "known",
      derived: "new",
      overridden: true,
    });
    expect(set.latest).toEqual(before.latest);

    expect(await clearOverride("pitch-dimensions", store)).toEqual({ ok: true });
    const cleared = await readPlacement(store);
    expect(cleared.overrides).toEqual({});
    expect(conceptStates(cleared, ITEMS)["pitch-dimensions"]).toMatchObject({
      state: "new",
      overridden: false,
    });
  });

  it("a second override of the same concept replaces the first; clearing an unset one is harmless", async () => {
    const store = await testStore();
    expect(await clearOverride("half-spaces", store)).toEqual({ ok: true });
    await setOverride("half-spaces", "known", store);
    await setOverride("half-spaces", "new", store);
    expect((await readPlacement(store)).overrides).toEqual({ "half-spaces": "new" });
  });

  it("resolves { ok: false } and never throws when the store or the schema refuses", async () => {
    const store = await testStore();
    expect(await setOverride("Not Kebab", "known", store)).toEqual({ ok: false });
    const broken = { ...store, transaction: () => Promise.reject(new Error("x")) };
    expect(await setOverride("half-spaces", "known", broken as never)).toEqual({ ok: false });
    expect(await clearOverride("half-spaces", broken as never)).toEqual({ ok: false });
  });
});

describe("savePfsa and skipPfsa (D-26)", () => {
  const ticked = { courses: ["level-2-data-analysis"], none: false, unsure: false };

  it("stores the answer in placement.pfsa and nowhere else", async () => {
    const store = await testStore();
    await recordPlacementAnswer(answer(1), store);
    expect(await savePfsa(ticked, store)).toEqual({ ok: true });
    const value = await readPlacement(store);
    expect(value.pfsa).toEqual({ asked: true, courses: ["level-2-data-analysis"] });
    expect(value.latest.q1).toBeDefined();
    expect(await store.settings.count()).toBe(2);
  });

  it("None and Not sure are stored as such, with no course", async () => {
    const store = await testStore();
    await savePfsa({ courses: [], none: true, unsure: false }, store);
    expect((await readPlacement(store)).pfsa).toEqual({ asked: true, courses: [], none: true });
    await savePfsa({ courses: [], none: false, unsure: true }, store);
    expect((await readPlacement(store)).pfsa).toEqual({ asked: true, courses: [], unsure: true });
  });

  it("an empty selection stores nothing", async () => {
    const store = await testStore();
    expect(await savePfsa({ courses: [], none: false, unsure: false }, store)).toEqual({
      ok: false,
      reason: "empty",
    });
    expect(await store.settings.get("placement")).toBeUndefined();
  });

  it("skip stores asked and skipped", async () => {
    const store = await testStore();
    expect(await skipPfsa(store)).toEqual({ ok: true });
    expect((await readPlacement(store)).pfsa).toEqual({ asked: true, courses: [], skipped: true });
  });

  it("a refused write reports reason write and never throws", async () => {
    const store = await testStore();
    const broken = { ...store, transaction: () => Promise.reject(new Error("x")) };
    expect(await savePfsa(ticked, broken as never)).toEqual({ ok: false, reason: "write" });
    expect(await skipPfsa(broken as never)).toEqual({ ok: false });
  });
});
