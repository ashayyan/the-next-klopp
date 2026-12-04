// @vitest-environment node
// homeSnapshot reads the stored `lastUnit` back (CR-A01): a unit written by recordStudyUnit must come
// out of the snapshot, so the recap cue can name it.
import { describe, expect, it } from "vitest";
import { setNowForWalker } from "./clock.ts";
import { homeSnapshot, lastPlayedOf, lastUnitOf, placementStartedOf } from "./homeSnapshot.ts";
import { recap } from "./recap.ts";
import { recordStudyUnit } from "./studyDays.ts";
import { testStore } from "./testing.ts";

describe("lastUnitOf", () => {
  it("reads a well-formed row and rejects a bad day", () => {
    const row = { key: "lastUnit", value: { kind: "review", day: "2026-11-29", count: 4 } };
    expect(lastUnitOf(row)).toMatchObject({ kind: "review", day: "2026-11-29", count: 4 });
    expect(
      lastUnitOf({ key: "lastUnit", value: { kind: "review", day: "dddd-dd-dd" } }),
    ).toBeNull();
    expect(lastUnitOf({ key: "lastUnit", value: { kind: "review", day: "2026-1-1" } })).toBeNull();
  });
});

describe("lastUnitOf with the 08-05 kinds", () => {
  it("reads watch-gym and chapter-end units like any other", () => {
    for (const kind of ["watch-gym", "chapter-end"]) {
      const row = { key: "lastUnit", value: { kind, day: "2026-11-29" } };
      expect(lastUnitOf(row)).toMatchObject({ kind, day: "2026-11-29" });
    }
    expect(
      lastUnitOf({ key: "lastUnit", value: { kind: "streak", day: "2026-11-29" } }),
    ).toBeNull();
  });

  it("the next action and the recap are the same as with a lesson-screen unit", async () => {
    const results = [];
    for (const kind of ["lesson-screen", "watch-gym", "chapter-end"] as const) {
      setNowForWalker(new Date("2026-11-29T09:00:00Z"));
      const store = await testStore();
      await store.transaction((tx) => recordStudyUnit(kind, 30_000, tx));
      setNowForWalker(new Date("2026-11-30T09:00:00Z"));
      const snap = await homeSnapshot({ store, available: [] });
      expect(snap.lastUnit?.kind).toBe(kind);
      const input = {
        today: snap.today,
        lastStudyDay: snap.lastStudyDay,
        lastUnit: snap.lastUnit,
        lessons: [],
        order: [],
        progress: snap.progress,
        due: snap.due,
        headingOf: () => undefined,
      };
      results.push({
        due: snap.due,
        session: snap.session,
        placementStarted: snap.placementStarted,
        recap: recap(input),
      });
    }
    expect(results[1]).toEqual(results[0]);
    expect(results[2]).toEqual(results[0]);
  });
});

describe("homeSnapshot lastUnit", () => {
  it("returns the unit recordStudyUnit wrote and feeds the recap cue", async () => {
    setNowForWalker(new Date("2026-11-29T09:00:00Z"));
    const store = await testStore();
    await store.transaction((tx) => recordStudyUnit("review", 30_000, tx, { count: 4 }));
    const snap = await homeSnapshot({ store, available: [] });
    expect(snap.lastUnit).toMatchObject({ kind: "review", day: "2026-11-29", count: 4 });
    expect(snap.lastStudyDay).toBe("2026-11-29");
    setNowForWalker(new Date("2026-11-30T09:00:00Z"));
    const next = await homeSnapshot({ store, available: [] });
    const out = recap({
      today: next.today,
      lastStudyDay: next.lastStudyDay,
      lastUnit: next.lastUnit,
      lessons: [],
      order: [],
      progress: next.progress,
      due: 0,
      headingOf: () => undefined,
    });
    expect(out?.cue ?? "").toContain("4");
  });
});

describe("placementStartedOf (07-18, T-07-42)", () => {
  const row = (value: unknown) => ({ key: "placement", value });

  it("is true once any part is not not-started", () => {
    expect(placementStartedOf(row({ parts: { "the-game": { status: "in-progress" } } }))).toBe(
      true,
    );
    expect(placementStartedOf(row({ parts: { "the-game": { status: "finished" } } }))).toBe(true);
    expect(
      placementStartedOf(
        row({ parts: { a: { status: "not-started" }, b: { status: "finished" } } }),
      ),
    ).toBe(true);
  });

  it("is false for no row, no parts, or only not-started parts", () => {
    expect(placementStartedOf(undefined)).toBe(false);
    expect(placementStartedOf(row({ parts: {} }))).toBe(false);
    expect(placementStartedOf(row({ parts: { a: { status: "not-started" } } }))).toBe(false);
  });

  it("is false and never throws for a malformed row or another key", () => {
    for (const value of [
      null,
      undefined,
      5,
      "x",
      [],
      { parts: null },
      { parts: 3 },
      { parts: { a: null } },
      { parts: { a: { status: 4 } } },
    ]) {
      expect(() => placementStartedOf(row(value))).not.toThrow();
      expect(placementStartedOf(row(value))).toBe(false);
    }
    expect(
      placementStartedOf({ key: "focus", value: { parts: { a: { status: "finished" } } } }),
    ).toBe(false);
  });
});

describe("homeSnapshot placementStarted", () => {
  it("reads the stored placement row by hand", async () => {
    const store = await testStore();
    expect((await homeSnapshot({ store, available: [] })).placementStarted).toBe(false);
    await store.settings.put({
      key: "placement",
      value: {
        version: 1,
        parts: {
          "the-game": {
            status: "in-progress",
            attemptNo: 1,
            startedAt: "2026-11-28T09:00:00.000Z",
          },
        },
        latest: {},
        overrides: {},
      },
    });
    expect((await homeSnapshot({ store, available: [] })).placementStarted).toBe(true);
  });

  it("says started when the store cannot be read, so home keeps the Phase 6 order", async () => {
    const snap = await homeSnapshot({
      store: {
        lessonProgress: {
          toArray: () => {
            throw new Error("blocked");
          },
        },
      } as never,
      available: [],
    });
    expect(snap.status).toBe("unavailable");
    expect(snap.placementStarted).toBe(true);
  });
});

describe("homeSnapshot nextClip (08-31, WG-03, T-08-74)", () => {
  const attempt = (clipId: string, at: string) => ({ kind: "watch-gym", at, payload: { clipId } });

  it("lastPlayedOf keeps the latest instant per clip and skips odd rows", () => {
    const played = lastPlayedOf([
      attempt("m1", "2026-12-01T09:00:00.000Z"),
      attempt("m1", "2026-12-03T09:00:00.000Z"),
      attempt("m1", "2026-12-02T09:00:00.000Z"),
      { kind: "review", at: "2026-12-04T09:00:00.000Z", payload: { clipId: "m2" } },
      { kind: "watch-gym", at: 5, payload: { clipId: "m3" } },
      { kind: "watch-gym", at: "2026-12-04T09:00:00.000Z", payload: null },
      { kind: "watch-gym", at: "2026-12-04T09:00:00.000Z", payload: { clipId: 7 } },
      null,
      "x",
    ]);
    expect([...played]).toEqual([["m1", "2026-12-03T09:00:00.000Z"]]);
  });

  it("offers a clip when nothing is due and the build has missions", async () => {
    setNowForWalker(new Date("2026-12-10T06:00:00Z"));
    const store = await testStore();
    const snap = await homeSnapshot({ store, available: [], missionIds: ["m1", "m2"] });
    expect(snap.session).toBe("clip");
  });

  it("still offers a clip when every mission was played (the least recent one)", async () => {
    setNowForWalker(new Date("2026-12-10T06:00:00Z"));
    const store = await testStore();
    for (const [id, at] of [
      ["m1", "2026-12-02T09:00:00.000Z"],
      ["m2", "2026-12-01T09:00:00.000Z"],
    ] as const) {
      await store.attempts.add({
        kind: "watch-gym",
        itemId: "q",
        correct: false,
        skills: [],
        ms: 0,
        at,
        payload: { clipId: id },
      } as never);
    }
    const snap = await homeSnapshot({ store, available: [], missionIds: ["m1", "m2"] });
    expect(snap.session).toBe("clip");
  });

  it("falls through to the Phase 6 order with no mission in the build", async () => {
    setNowForWalker(new Date("2026-12-10T06:00:00Z"));
    const store = await testStore();
    const snap = await homeSnapshot({ store, available: [], missionIds: [] });
    // Never a clip; what the build's next lesson and cards allow, as before 08-31.
    expect(snap.session).not.toBe("clip");
  });

  it("WR-05: a failed attempts read does not blank the due count or the session offer", async () => {
    setNowForWalker(new Date("2026-12-10T06:00:00Z"));
    const store = await testStore();
    await store.cards.put({
      cardId: "lesson-0/q00",
      lessonId: "lesson-0",
      itemId: "q00",
      itemType: "choice",
      track: "t01",
      chapter: "part-a",
      skills: ["pitch-areas"],
      modelVersion: "FSRS-6",
      dueDay: "2026-12-09",
      fsrs: {
        stability: 3,
        difficulty: 5,
        state: 2,
        scheduleStatus: "review",
        dueAt: "2026-12-09T12:00:00.000Z",
        lastReviewAt: "2026-12-06T12:00:00.000Z",
        reps: 1,
        lapses: 0,
        scheduledDays: 3,
        learningStep: 0,
      },
    });
    const available = [{ id: "lesson-0", quiz: [{ id: "q00" }] }];
    const healthy = await homeSnapshot({ store, available, missionIds: ["m1"] });
    expect(healthy.due).toBe(1);
    expect(healthy.session).toBe("due");
    store.attempts.toArray = () => Promise.reject(new Error("blocked"));
    const snap = await homeSnapshot({ store, available, missionIds: ["m1"] });
    expect(snap.due).toBe(1);
    expect(snap.session).toBe("due");
  });

  it("WR-05: with no due card, a failed attempts read still offers the first clip", async () => {
    setNowForWalker(new Date("2026-12-10T06:00:00Z"));
    const store = await testStore();
    store.attempts.toArray = () => Promise.reject(new Error("blocked"));
    const snap = await homeSnapshot({ store, available: [], missionIds: ["m1", "m2"] });
    expect(snap.session).toBe("clip");
  });
});
