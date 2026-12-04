// @vitest-environment node
// Saving a Watch Gym answer (08-08, D-33): one attempts row of kind watch-gym and one study unit in
// one transaction, no review card and no review log; a refused write resolves false and never throws.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { ProgressStore } from "../progress/store.ts";
import { testStore } from "../progress/testing.ts";
import { type Mission, type MissionQuestion, missionSchema } from "../schemas/watchGym.ts";
import { recordWatchGymAttempt, unitForClip } from "./record.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const tap: Mission = missionSchema.parse(
  JSON.parse(
    readFileSync(
      join(ROOT, "content", "_fixtures", "watch-gym", "level-1", "fx-wg-tap", "mission.json"),
      "utf8",
    ),
  ),
);
const question = tap.questions[0] as MissionQuestion;
const at = new Date("2026-11-30T09:00:00.000Z");

describe("recordWatchGymAttempt", () => {
  it("writes one watch-gym attempt and one study day, and no card or review log", async () => {
    const store = await testStore();
    const saved = await recordWatchGymAttempt(
      tap,
      question,
      { kind: "tap", tap: { x: 98.2, y: 25.1 }, errorM: 1.33, correct: true },
      { ms: 5200, at },
      store,
    );
    expect(saved).toBe(true);
    const attempts = await store.attempts.toArray();
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      kind: "watch-gym",
      itemId: "shot-spot",
      correct: true,
      payload: { clipId: "fx-wg-tap", tap: { x: 98.2, y: 25.1 }, errorM: 1.33 },
    });
    expect(await store.studyDays.count()).toBe(1);
    expect((await store.studyDays.toArray())[0]?.units).toBe(1);
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({ kind: "watch-gym" });
    expect(await store.cards.count()).toBe(0);
    expect(await store.reviewLogs.count()).toBe(0);
  });

  it("records 'Show the answer' as an ungraded row with neither a tap nor a choice", async () => {
    const store = await testStore();
    expect(
      await recordWatchGymAttempt(tap, question, { kind: "shown" }, { ms: 0, at }, store),
    ).toBe(true);
    const [row] = await store.attempts.toArray();
    expect(row).toMatchObject({
      kind: "watch-gym",
      correct: false,
      payload: { clipId: "fx-wg-tap" },
    });
    expect(row && "choiceId" in row).toBe(false);
  });

  it("resolves false, writing nothing, when the outcome does not fit the question", async () => {
    const store = await testStore();
    const saved = await recordWatchGymAttempt(
      tap,
      question,
      { kind: "zone", cell: "c5-r1", correct: true },
      { ms: 10, at },
      store,
    );
    expect(saved).toBe(false);
    expect(await store.attempts.count()).toBe(0);
    expect(await store.studyDays.count()).toBe(0);
  });

  it("resolves false when the store refuses the write, and never throws", async () => {
    const store = await testStore();
    const broken: ProgressStore = {
      ...store,
      transaction: () => Promise.reject(new Error("QuotaExceededError")),
    };
    await expect(
      recordWatchGymAttempt(
        tap,
        question,
        { kind: "tap", tap: { x: 50, y: 30 }, errorM: 50.1, correct: false },
        { ms: 10, at },
        broken,
      ),
    ).resolves.toBe(false);
  });

  it("keeps both writes or neither: a failing study-day write leaves no attempt", async () => {
    const store = await testStore();
    const failing: ProgressStore = {
      ...store,
      transaction: (fn) =>
        store.transaction((tx) =>
          fn({
            ...tx,
            studyDays: {
              ...tx.studyDays,
              put: () => Promise.reject(new Error("write refused")),
            },
          }),
        ),
    };
    const saved = await recordWatchGymAttempt(
      tap,
      question,
      { kind: "tap", tap: { x: 99, y: 25 }, errorM: 0.5, correct: true },
      { ms: 10, at },
      failing,
    );
    expect(saved).toBe(false);
    expect(await store.attempts.count()).toBe(0);
  });
});

describe("recordWatchGymAttempt unit kind (08-31, WG-03)", () => {
  it("unitForClip picks short-session for a low-energy session and watch-gym otherwise", () => {
    expect(unitForClip(true)).toBe("short-session");
    expect(unitForClip(false)).toBe("watch-gym");
  });

  it("counts a low-energy clip as a short-session unit and sets lowEnergy, still no card", async () => {
    const store = await testStore();
    expect(
      await recordWatchGymAttempt(
        tap,
        question,
        { kind: "shown" },
        { ms: 1000, at, unit: "short-session" },
        store,
      ),
    ).toBe(true);
    const [day] = await store.studyDays.toArray();
    expect(day).toMatchObject({ units: 1, lowEnergy: true });
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({ kind: "short-session" });
    expect((await store.attempts.toArray())[0]).toMatchObject({ kind: "watch-gym" });
    expect(await store.cards.count()).toBe(0);
  });

  it("leaves lowEnergy false for an ordinary clip", async () => {
    const store = await testStore();
    await recordWatchGymAttempt(tap, question, { kind: "shown" }, { ms: 1000, at }, store);
    expect((await store.studyDays.toArray())[0]).toMatchObject({ lowEnergy: false });
  });
});
